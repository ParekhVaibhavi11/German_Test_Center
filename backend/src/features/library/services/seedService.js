import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  TESTS_ROOT,
  computePackageHash,
  exists,
  readJsonClean,
  validatePackage,
} from './packageUtils.js';
import { answerKeyProblems, collectAssets, collectQuestions } from '../../scoring/paperValidation.js';
import { measurePackageAudioSeconds } from './audioDuration.js';

export const SUPPORTED_LEVELS = new Set(['A1', 'A2', 'B1']);
export const VALID_MODULES = ['listening', 'reading', 'grammar', 'writing'];

function slugifyId(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-');
}

function normalizeCategoryLookup(categories) {
  const map = new Map();
  for (const cat of categories) {
    map.set(`${cat.level}:${cat.slug}`, cat);
    if (cat.level === 'B1' && cat.slug.startsWith('b1-')) {
      map.set(`B1:${cat.slug.slice(3)}`, cat);
    }
  }
  return map;
}

async function copyDir(src, dest) {
  await fs.mkdir(dest, { recursive: true });
  const entries = await fs.readdir(src, { withFileTypes: true });
  for (const entry of entries) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      await copyDir(s, d);
    } else {
      await fs.copyFile(s, d);
    }
  }
}

/**
 * Step 1: Read source package manifest, config, and declared module files without mutating live storage.
 */
export async function readSourcePackage(sourceRoot, entry) {
  const folderName = typeof entry === 'string' ? entry : entry?.folder || entry?.id;
  if (!folderName || typeof folderName !== 'string') {
    throw new Error('Catalog entry is missing a valid folder/id');
  }
  const pkgDir = path.join(sourceRoot, folderName);
  if (!(await exists(pkgDir))) {
    throw new Error(`Source package directory not found: ${pkgDir}`);
  }

  const config = await readJsonClean(path.join(pkgDir, 'config.json'));
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    throw new Error('config.json must be a JSON object');
  }

  const declared = Array.isArray(config.sections)
    ? config.sections
    : ['listening', 'reading', 'writing'];

  const modulesData = {};
  for (const mod of declared) {
    const isWriting = mod === 'writing';
    const bodyRel = `${mod}/${isWriting ? 'tasks.json' : 'questions.json'}`;
    const ansRel = `${mod}/answers.json`;
    const body = await readJsonClean(path.join(pkgDir, bodyRel));
    const answersObj =
      isWriting && !(await exists(path.join(pkgDir, ansRel)))
        ? {}
        : await readJsonClean(path.join(pkgDir, ansRel));
    const answers = { ...(answersObj?.answers || {}) };
    if (answersObj?.wordSearch?.question && answersObj?.wordSearch?.acceptedAnswers) {
      answers[answersObj.wordSearch.question] = answersObj.wordSearch.acceptedAnswers;
    }
    modulesData[mod] = { body, answers };
  }

  return { folderName, pkgDir, config, declared, modulesData };
}

/**
 * Step 2: Validate explicit configuration (A1/A2/B1 level, explicit category, schemaVersion, sections).
 */
export function validateConfiguration(pkg, entry, categoriesByKey) {
  const errors = [];
  const { config, declared } = pkg;

  if (config.schemaVersion != null && config.schemaVersion !== 1) {
    errors.push(`Unsupported schemaVersion: ${config.schemaVersion}`);
  }

  const rawLevel = config.level ?? (typeof entry === 'object' ? entry?.level : null);
  const level = rawLevel ? String(rawLevel).trim().toUpperCase() : '';
  if (!SUPPORTED_LEVELS.has(level)) {
    errors.push(
      `Explicit level (A1, A2, or B1) is required in config.json or catalog entry; got "${rawLevel ?? ''}"`
    );
  }

  const rawCategory =
    config.categorySlug ??
    config.category ??
    (typeof entry === 'object' ? entry?.categorySlug ?? entry?.category : null);
  const categorySlug = rawCategory ? String(rawCategory).trim().toLowerCase() : '';
  const category = level && categorySlug ? categoriesByKey.get(`${level}:${categorySlug}`) : null;
  if (!categorySlug) {
    errors.push('Explicit categorySlug is required in config.json or catalog entry (name inference is disabled)');
  } else if (!category) {
    errors.push(`Unknown categorySlug "${categorySlug}" for level "${level || '?'}"`);
  }

  if (!Array.isArray(declared) || declared.length === 0) {
    errors.push('config.sections must be a non-empty array');
  } else {
    if (new Set(declared).size !== declared.length) {
      errors.push('config.sections contains duplicate modules');
    }
    for (const mod of declared) {
      if (!VALID_MODULES.includes(mod)) {
        errors.push(`Unsupported module in config.sections: "${mod}"`);
      }
    }
  }

  const title = String(
    pkg.folderName || config.title || config.name || (typeof entry === 'object' ? entry?.name : '')
  ).trim();
  if (!title) {
    errors.push('Paper title/name is required');
  }

  return {
    passed: errors.length === 0,
    errors,
    metadata: { level, category, categorySlug: category?.slug || categorySlug, title },
  };
}

/**
 * Step 3: Validate question types and duplicate question IDs across modules.
 */
export function validateQuestionTypes(pkg) {
  const errors = [];
  const modules = {};

  for (const mod of pkg.declared) {
    const modEntry = pkg.modulesData[mod];
    if (!modEntry) {
      errors.push(`${mod}: module payload not loaded`);
      continue;
    }
    if (mod === 'writing') {
      const tasks = Array.isArray(modEntry.body?.tasks) ? modEntry.body.tasks : [];
      if (tasks.length === 0) {
        errors.push('writing: no tasks defined');
      }
      const { problems } = collectQuestions(modEntry.body);
      errors.push(...problems.map((p) => `${mod}: ${p}`));
      modules[mod] = { present: true, count: tasks.length };
    } else {
      const { questions, problems } = collectQuestions(modEntry.body);
      errors.push(...problems.map((p) => `${mod}: ${p}`));
      if (questions.size === 0) {
        errors.push(`${mod}: no questions defined`);
      }
      modules[mod] = { present: true, count: questions.size };
    }
  }

  return { passed: errors.length === 0, errors, modules };
}

/**
 * Step 4: Validate answer keys and referenced media assets (images/audio).
 */
export async function validateAnswersAndMedia(pkg) {
  const errors = [];

  for (const mod of pkg.declared) {
    const { body, answers } = pkg.modulesData[mod];
    const keyProblems = answerKeyProblems(body, answers);
    errors.push(...keyProblems.map((p) => `${mod}: ${p}`));

    const assets = collectAssets(body);
    if (mod === 'listening' && body.audioMode !== 'perTask' && pkg.config.audio !== null) {
      assets.push(pkg.config.audio || 'listening/audio.mp3');
    }

    for (const ref of new Set(assets)) {
      if (/^(https?:|data:|blob:)/i.test(ref)) continue;
      const resolved = path.resolve(pkg.pkgDir, ref);
      const relative = path.relative(pkg.pkgDir, resolved);
      const validPath = !relative.startsWith('..') && !path.isAbsolute(relative);
      const stat = validPath ? await fs.stat(resolved).catch(() => null) : null;
      if (!stat || !stat.isFile() || stat.size <= 0) {
        errors.push(`${mod}: missing or empty media asset "${ref}"`);
      }
    }
  }

  return { passed: errors.length === 0, errors };
}

/**
 * Step 5: Validate scoring readiness, module order, and duration consistency.
 */
export async function validateScoringAndModuleOrder(pkg) {
  const errors = [];

  for (const mod of pkg.declared) {
    const { body } = pkg.modulesData[mod];
    const cfgMin = pkg.config.durations?.[mod];
    const bodyMin = body?.durationMinutes;
    const effective = Number(bodyMin ?? cfgMin);

    if (!Number.isFinite(effective) || effective <= 0) {
      errors.push(`${mod}: invalid duration (${bodyMin ?? cfgMin})`);
    }
    if (cfgMin != null && bodyMin != null && Number(cfgMin) !== Number(bodyMin)) {
      errors.push(`${mod}: config duration (${cfgMin}) and module duration (${bodyMin}) disagree`);
    }
  }

  const pkgValidation = await validatePackage(pkg.pkgDir, pkg.config.testId ?? pkg.config.id ?? pkg.folderName,
    slugifyId(pkg.config.paperId ?? pkg.folderName));
  if (!pkgValidation.passed) {
    for (const err of pkgValidation.errors) {
      if (!errors.includes(err)) errors.push(err);
    }
  }

  return {
    passed: errors.length === 0,
    errors,
    modules: pkgValidation.modules,
  };
}

/**
 * Step 6: Check permanent paper identifier.
 */
export function checkPermanentPaperId(pkg, entry) {
  const errors = [];
  const explicitUid =
    pkg.config.paperId ??
    (typeof entry === 'object' ? entry?.paperId : null) ??
    pkg.config.testId ??
    pkg.config.id ??
    pkg.folderName;

  const paperUid = slugifyId(explicitUid);
  if (!paperUid) {
    errors.push('Unable to resolve permanent paper ID');
  }

  return {
    passed: errors.length === 0,
    errors,
    paperUid,
    canonicalId: slugifyId(pkg.folderName),
  };
}

/**
 * Step 7: Calculate deterministic SHA-256 content hash.
 */
export async function calculateContentHash(pkgDir) {
  return computePackageHash(pkgDir);
}

async function stagePackageIntoRoot(pkgDir, targetDir) {
  if (path.resolve(pkgDir) === path.resolve(targetDir)) return { staged: false, cleanup: async () => {} };
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'cbt-seed-stage-'));
  await copyDir(pkgDir, tmpDir);
  await fs.mkdir(path.dirname(targetDir), { recursive: true });
  await copyDir(tmpDir, targetDir);
  return {
    staged: true,
    cleanup: async () => {
      await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    },
  };
}

/**
 * Steps 8 & 9: Insert/update within a transaction, versioning published papers to preserve attempts,
 * and publish only when validation passed.
 */
export async function upsertAndPublishInTransaction(
  client,
  {
    canonicalId,
    paperUid,
    title,
    level,
    categoryId,
    packageHash,
    validationReport,
    sourceMetadata,
    audioSeconds = 0,
    publish = true,
  }
) {
  const existingRes = await client.query(
    `SELECT id, paper_uid, content_version, status, package_hash, level, category_id, name
     FROM test_papers
     WHERE paper_uid = $1 OR id = $2
     ORDER BY content_version DESC, created_at DESC
     LIMIT 1`,
    [paperUid, canonicalId]
  );

  const existing = existingRes.rows[0] || null;
  let targetId = canonicalId;
  let contentVersion = 1;
  let action = 'inserted';

  if (existing) {
    const sameHash = existing.package_hash === packageHash;

    if (sameHash && (existing.status === 'published' || existing.status === 'archived')) {
      return {
        action: 'skipped',
        paperId: existing.id,
        paperUid: existing.paper_uid,
        contentVersion: existing.content_version,
        status: existing.status,
      };
    }

    if (existing.status === 'draft') {
      const sameMeta =
        existing.level === level &&
        existing.category_id === categoryId &&
        existing.name === title;

      if (sameHash && sameMeta && !publish) {
        return {
          action: 'skipped',
          paperId: existing.id,
          paperUid: existing.paper_uid,
          contentVersion: existing.content_version,
          status: existing.status,
        };
      }

      targetId = existing.id;
      contentVersion = existing.content_version || 1;
      action = 'updated';
      await client.query(
        `UPDATE test_papers
         SET name = $2,
             level = $3,
             category_id = $4,
             paper_uid = $5,
             package_hash = $6,
             validation = $7,
             source_metadata = $8,
             audio_seconds = $9,
             updated_at = NOW()
         WHERE id = $1 AND status = 'draft'`,
        [
          targetId,
          title,
          level,
          categoryId,
          paperUid,
          packageHash,
          JSON.stringify(validationReport),
          JSON.stringify(sourceMetadata),
          audioSeconds,
        ]
      );
    } else {
      const maxRes = await client.query(
        `SELECT COALESCE(MAX(content_version), 0)::int AS max_ver
         FROM test_papers
         WHERE paper_uid = $1 OR id = $2 OR id LIKE $3`,
        [paperUid, canonicalId, `${paperUid}-v%`]
      );
      contentVersion = Math.max((existing.content_version || 1) + 1, (maxRes.rows[0]?.max_ver || 0) + 1);
      targetId = `${paperUid}-v${contentVersion}`;
      while (true) {
        const clash = await client.query('SELECT 1 FROM test_papers WHERE id = $1', [targetId]);
        if (clash.rowCount === 0) break;
        contentVersion += 1;
        targetId = `${paperUid}-v${contentVersion}`;
      }
      action = 'versioned';

      if (existing.status === 'published') {
        await client.query(
          `UPDATE test_papers SET status = 'archived', updated_at = NOW() WHERE id = $1`,
          [existing.id]
        );
      }

      await client.query(
        `INSERT INTO test_papers (
           id, paper_uid, content_version, name, level, category_id, status,
           package_hash, validation, audio_seconds, replaces_test_id, source_metadata
         )
         VALUES ($1, $2, $3, $4, $5, $6, 'draft', $7, $8, $9, $10, $11)`,
        [
          targetId,
          paperUid,
          contentVersion,
          title,
          level,
          categoryId,
          packageHash,
          JSON.stringify(validationReport),
          audioSeconds,
          existing.id,
          JSON.stringify(sourceMetadata),
        ]
      );
    }
  } else {
    await client.query(
      `INSERT INTO test_papers (
         id, paper_uid, content_version, name, level, category_id, status,
         package_hash, validation, audio_seconds, source_metadata
       )
       VALUES ($1, $2, 1, $3, $4, $5, 'draft', $6, $7, $8, $9)`,
      [
        targetId,
        paperUid,
        title,
        level,
        categoryId,
        packageHash,
        JSON.stringify(validationReport),
        audioSeconds,
        JSON.stringify(sourceMetadata),
      ]
    );
  }

  let finalStatus = 'draft';
  if (publish && validationReport.passed) {
    await client.query(
      `UPDATE test_papers
       SET status = 'published',
           published_at = COALESCE(published_at, NOW()),
           updated_at = NOW()
       WHERE id = $1 AND status = 'draft'`,
      [targetId]
    );
    finalStatus = 'published';
    if (action === 'inserted') action = 'published';
  }

  return {
    action,
    paperId: targetId,
    paperUid,
    contentVersion,
    status: finalStatus,
  };
}

/**
 * Execute the full 9-step controlled seed process.
 */
export async function runControlledSeed(
  pool,
  {
    sourceRoot = TESTS_ROOT,
    targetRoot = TESTS_ROOT,
    dryRun = false,
    publish = true,
    includeWorksheets = false,
    limit = null,
    filter = null,
  } = {}
) {
  const indexPath = path.join(sourceRoot, 'index.json');
  const rawIndex = await fs.readFile(indexPath, 'utf8');
  let entries = JSON.parse(rawIndex.replace(/^\uFEFF/, ''));
  if (!Array.isArray(entries)) {
    throw new Error(`Expected array in ${indexPath}`);
  }

  if (filter) {
    const needle = String(filter).toLowerCase();
    entries = entries.filter((e) => {
      const id = typeof e === 'string' ? e : e?.id || '';
      return id.toLowerCase().includes(needle);
    });
  }
  if (limit && Number.isInteger(limit) && limit > 0) {
    entries = entries.slice(0, limit);
  }

  const catRes = await pool.query('SELECT id, level, name, slug FROM test_categories');
  const categoriesByKey = normalizeCategoryLookup(catRes.rows);

  const report = {
    startedAt: new Date().toISOString(),
    sourceRoot,
    targetRoot,
    dryRun,
    publish,
    summary: {
      total: entries.length,
      passed: 0,
      failed: 0,
      inserted: 0,
      updated: 0,
      versioned: 0,
      skipped: 0,
      published: 0,
    },
    results: [],
  };

  for (const entry of entries) {
    const entryLabel = typeof entry === 'string' ? entry : entry?.id || 'unknown';
    const stages = {};
    const errors = [];

    try {
      const pkg = await readSourcePackage(sourceRoot, entry);
      stages.read = 'ok';

      const cfgRes = validateConfiguration(pkg, entry, categoriesByKey);
      stages.config = cfgRes.passed ? 'ok' : 'failed';
      errors.push(...cfgRes.errors);

      const qRes = validateQuestionTypes(pkg);
      stages.questionTypes = qRes.passed ? 'ok' : 'failed';
      errors.push(...qRes.errors);

      const amRes = await validateAnswersAndMedia(pkg);
      stages.answersAndMedia = amRes.passed ? 'ok' : 'failed';
      errors.push(...amRes.errors);

      const smRes = await validateScoringAndModuleOrder(pkg);
      stages.scoringAndModuleOrder = smRes.passed ? 'ok' : 'failed';
      errors.push(...smRes.errors);

      const idRes = checkPermanentPaperId(pkg, entry);
      stages.permanentPaperId = idRes.passed ? 'ok' : 'failed';
      errors.push(...idRes.errors);

      const packageHash = await calculateContentHash(pkg.pkgDir);
      stages.contentHash = packageHash;

      const validationPassed = errors.length === 0;
      const validationReport = {
        passed: validationPassed,
        errors,
        modules: smRes.modules || qRes.modules,
        stages,
        validatedAt: new Date().toISOString(),
      };

      if (!validationPassed) {
        report.summary.failed++;
        report.results.push({
          entry: entryLabel,
          paperId: idRes.canonicalId,
          paperUid: idRes.paperUid,
          level: cfgRes.metadata.level || null,
          categorySlug: cfgRes.metadata.categorySlug || null,
          packageHash,
          action: 'failed_validation',
          status: 'rejected',
          errors,
          stages,
        });
        continue;
      }

      report.summary.passed++;

      const isWorksheet = ['worksheet', 'b1-worksheet'].includes(cfgRes.metadata.categorySlug);
      const shouldPublish = publish && (!isWorksheet || includeWorksheets);

      if (dryRun) {
        report.results.push({
          entry: entryLabel,
          paperId: idRes.canonicalId,
          paperUid: idRes.paperUid,
          level: cfgRes.metadata.level,
          categorySlug: cfgRes.metadata.categorySlug,
          packageHash,
          action: 'dry_run_valid',
          status: shouldPublish ? 'would_publish' : 'would_draft',
          errors: [],
          stages,
        });
        continue;
      }

      const client = await pool.connect();
      let staging = { staged: false, cleanup: async () => {} };
      try {
        staging = await stagePackageIntoRoot(pkg.pkgDir, path.join(targetRoot, pkg.folderName));
        const { audioSeconds } = await measurePackageAudioSeconds(pkg.pkgDir);
        await client.query('BEGIN');
        const dbOutcome = await upsertAndPublishInTransaction(client, {
          canonicalId: idRes.canonicalId,
          paperUid: idRes.paperUid,
          title: cfgRes.metadata.title,
          level: cfgRes.metadata.level,
          categoryId: cfgRes.metadata.category.id,
          packageHash,
          validationReport,
          sourceMetadata: {
            folder: pkg.folderName,
            sourceRoot: path.basename(sourceRoot),
            seededAt: new Date().toISOString(),
          },
          audioSeconds,
          publish: shouldPublish,
        });
        await client.query('COMMIT');

        if (dbOutcome.action === 'inserted') report.summary.inserted++;
        else if (dbOutcome.action === 'updated') report.summary.updated++;
        else if (dbOutcome.action === 'versioned') report.summary.versioned++;
        else if (dbOutcome.action === 'skipped') report.summary.skipped++;
        else if (dbOutcome.action === 'published') {
          report.summary.inserted++;
          report.summary.published++;
        }
        if (dbOutcome.status === 'published' && dbOutcome.action !== 'published' && dbOutcome.action !== 'skipped') {
          report.summary.published++;
        }

        report.results.push({
          entry: entryLabel,
          paperId: dbOutcome.paperId,
          paperUid: dbOutcome.paperUid,
          contentVersion: dbOutcome.contentVersion,
          level: cfgRes.metadata.level,
          categorySlug: cfgRes.metadata.categorySlug,
          packageHash,
          action: dbOutcome.action,
          status: dbOutcome.status,
          errors: [],
          stages,
        });
      } catch (txErr) {
        await client.query('ROLLBACK').catch(() => {});
        throw txErr;
      } finally {
        client.release();
        await staging.cleanup();
      }
    } catch (err) {
      report.summary.failed++;
      report.results.push({
        entry: entryLabel,
        action: 'failed_error',
        status: 'error',
        errors: [err.message],
        stages,
      });
    }
  }

  report.finishedAt = new Date().toISOString();
  return report;
}
