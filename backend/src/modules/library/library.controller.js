import fs from 'node:fs/promises';
import path from 'node:path';
import { pool } from '../../config/db.js';
import { TESTS_ROOT, computePackageHash, readJsonClean, readModuleDurations, resolvePaperDir, updatePackageDurations, validatePackage } from './packageUtils.js';

async function getStudentAllowedLevels(userId) {
  const { rows: userRows } = await pool.query(
    'SELECT course_level FROM users WHERE id = $1',
    [userId]
  );
  const individualLevel = userRows[0]?.course_level;
  if (individualLevel && ['A1', 'A2', 'B1'].includes(individualLevel)) {
    return [individualLevel];
  }

  const { rows } = await pool.query(
    `SELECT DISTINCT b.level
     FROM batches b
     INNER JOIN batch_members bm ON bm.batch_id = b.id
     WHERE bm.user_id = $1
       AND bm.member_role = 'student'
       AND b.is_active = TRUE`,
    [userId]
  );
  return rows.map((r) => r.level).filter((lvl) => ['A1', 'A2', 'B1'].includes(lvl));
}

export async function listLibraryCategories(req, res) {
  try {
    const { level } = req.query;
    const isStudent = req.user.role === 'student';
    const allowedLevels = isStudent ? await getStudentAllowedLevels(req.user.id) : null;

    if (isStudent && allowedLevels.length === 0) {
      return res.json({ categories: [], allowedLevels: [] });
    }

    const params = [];
    const conditions = [];
    if (isStudent) {
      params.push(allowedLevels);
      conditions.push(`level = ANY($${params.length}::text[])`);
    }
    if (level && ['A1', 'A2', 'B1'].includes(level)) {
      params.push(level);
      conditions.push(`level = $${params.length}`);
    }
    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await pool.query(
      `SELECT id, level, name, slug
       FROM test_categories
       ${where}
       ORDER BY level ASC, name ASC`,
      params
    );
    return res.json({
      categories: rows,
      ...(isStudent ? { allowedLevels } : {}),
    });
  } catch (err) {
    console.error('List library categories error:', err);
    return res.status(500).json({ error: 'Failed to load categories' });
  }
}

export async function listLibrary(req, res) {
  try {
    const { status, level, categoryId, q } = req.query;
    const isStudent = req.user.role === 'student';
    const allowedLevels = isStudent ? await getStudentAllowedLevels(req.user.id) : null;

    if (isStudent && allowedLevels.length === 0) {
      return res.json({ papers: [], allowedLevels: [] });
    }

    const conditions = [];
    const params = [];

    if (isStudent) {
      conditions.push(`tp.status = 'published'`);
      params.push(allowedLevels);
      conditions.push(`tp.level = ANY($${params.length}::text[])`);
    } else if (status && ['draft', 'published', 'archived'].includes(status)) {
      params.push(status);
      conditions.push(`tp.status = $${params.length}`);
    }

    if (level && ['A1', 'A2', 'B1'].includes(level)) {
      params.push(level);
      conditions.push(`tp.level = $${params.length}`);
    }

    if (categoryId) {
      params.push(Number(categoryId));
      conditions.push(`tp.category_id = $${params.length}`);
    }

    if (q?.trim()) {
      params.push(`%${q.trim().toLowerCase()}%`);
      conditions.push(`(LOWER(tp.name) LIKE $${params.length} OR LOWER(tp.id) LIKE $${params.length})`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const { rows } = await pool.query(
      `SELECT tp.*, tc.name AS category_name, tc.slug AS category_slug
       FROM test_papers tp
       LEFT JOIN test_categories tc ON tc.id = tp.category_id
       ${whereClause}
       ORDER BY tp.updated_at DESC`,
      params
    );

    const normalizeSlug = (s) => String(s || '').toLowerCase().replace(/[\s_-]+/g, '-');
    let dirEntries = [];
    try {
      dirEntries = await fs.readdir(TESTS_ROOT, { withFileTypes: true });
    } catch {
      dirEntries = [];
    }
    const dirMap = new Map(
      dirEntries
        .filter((e) => e.isDirectory() && e.name !== '.kilo')
        .map((e) => [normalizeSlug(e.name), path.join(TESTS_ROOT, e.name)])
    );

    const fileExists = async (filePath) => {
      try {
        await fs.access(filePath);
        return true;
      } catch {
        return false;
      }
    };

    const papersWithModules = await Promise.all(
      rows.map(async (paper) => {
        if (Array.isArray(paper.validation?.modules) && paper.validation.modules.length > 0) {
          return { ...paper, modules: paper.validation.modules };
        }
        try {
          const dir = dirMap.get(normalizeSlug(paper.id)) || resolvePaperDir(paper.id);
          const modules = [];
          if (
            (await fileExists(path.join(dir, 'listening', 'questions.json'))) &&
            (await fileExists(path.join(dir, 'listening', 'answers.json')))
          ) {
            modules.push('listening');
          }
          if (
            (await fileExists(path.join(dir, 'reading', 'questions.json'))) &&
            (await fileExists(path.join(dir, 'reading', 'answers.json')))
          ) {
            modules.push('reading');
          }
          if (
            (await fileExists(path.join(dir, 'grammar', 'questions.json'))) &&
            (await fileExists(path.join(dir, 'grammar', 'answers.json')))
          ) {
            modules.push('grammar');
          }
          if (await fileExists(path.join(dir, 'writing', 'tasks.json'))) {
            modules.push('writing');
          }
          return { ...paper, modules };
        } catch {
          return { ...paper, modules: [] };
        }
      })
    );

    const countsRes = await pool.query(
      `SELECT
         COUNT(*)::int AS all,
         COUNT(*) FILTER (WHERE status = 'draft')::int AS draft,
         COUNT(*) FILTER (WHERE status = 'published')::int AS published,
         COUNT(*) FILTER (WHERE status = 'archived')::int AS archived
       FROM test_papers`
    );

    return res.json({
      papers: papersWithModules,
      counts: countsRes.rows[0],
      ...(isStudent ? { allowedLevels } : {}),
    });
  } catch (err) {
    console.error('List library error:', err);
    return res.status(500).json({ error: 'Failed to load test library' });
  }
}

export async function getPaperDetails(req, res) {
  try {
    const { id } = req.params;
    const { rows } = await pool.query(
      `SELECT tp.*, tc.name AS category_name
       FROM test_papers tp
       LEFT JOIN test_categories tc ON tc.id = tp.category_id
       WHERE tp.id = $1`,
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Test paper not found' });
    }
    const corrections = await pool.query(
      'SELECT * FROM question_corrections WHERE test_id = $1 ORDER BY updated_at DESC',
      [id]
    );
    const dirPath = await resolvePaperDir(id, rows[0].name || '');
    const durations = await readModuleDurations(dirPath).catch(() => ({}));
    return res.json({ paper: rows[0], corrections: corrections.rows, durations });
  } catch (err) {
    console.error('Get paper details error:', err);
    return res.status(500).json({ error: 'Failed to load paper details' });
  }
}

export async function updateDraftPaper(req, res) {
  try {
    const { id } = req.params;
    const { name, level, category_id } = req.body;
    const { rows } = await pool.query(
      `UPDATE test_papers
       SET name = COALESCE($1, name),
           level = COALESCE($2, level),
           category_id = COALESCE($3, category_id),
           updated_at = NOW()
       WHERE id = $4 AND status = 'draft'
       RETURNING *`,
      [name?.trim() || null, level || null, category_id ? Number(category_id) : null, id]
    );
    if (rows.length === 0) {
      return res.status(400).json({ error: 'Only draft papers can be edited' });
    }
    return res.json({ paper: rows[0] });
  } catch (err) {
    console.error('Update draft paper error:', err);
    return res.status(500).json({ error: 'Failed to update draft paper' });
  }
}

export async function updatePaperDurations(req, res) {
  try {
    const { id } = req.params;
    const { durations } = req.body || {};
    if (!durations || typeof durations !== 'object') {
      return res.status(400).json({ error: 'durations object is required' });
    }
    const { rows } = await pool.query(
      'SELECT id, name FROM test_papers WHERE id = $1',
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Test paper not found' });
    }
    const dirPath = await resolvePaperDir(id, rows[0].name || '');
    const updated = await updatePackageDurations(dirPath, durations);
    await pool.query('UPDATE test_papers SET updated_at = NOW() WHERE id = $1', [id]);
    return res.json({ durations: updated });
  } catch (err) {
    if (err.message?.startsWith('Invalid duration')) {
      return res.status(400).json({ error: err.message });
    }
    console.error('Update paper durations error:', err);
    return res.status(500).json({ error: 'Failed to update module timings' });
  }
}

export async function validatePaper(req, res) {
  try {
    const { id } = req.params;
    const { rows: existing } = await pool.query('SELECT name FROM test_papers WHERE id = $1', [id]);
    if (existing.length === 0) return res.status(404).json({ error: 'Test paper not found' });
    const dirPath = await resolvePaperDir(id, existing[0].name);
    const validation = await validatePackage(dirPath);
    const { rows } = await pool.query(
      `UPDATE test_papers SET validation = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
      [JSON.stringify(validation), id]
    );
    return res.json({ paper: rows[0], validation });
  } catch (err) {
    console.error('Validate paper error:', err);
    return res.status(500).json({ error: 'Failed to validate package' });
  }
}

export async function publishPaper(req, res) {
  try {
    const { id } = req.params;
    const { rows: existing } = await pool.query('SELECT name FROM test_papers WHERE id = $1', [id]);
    if (existing.length === 0) return res.status(404).json({ error: 'Test paper not found' });
    const dirPath = await resolvePaperDir(id, existing[0].name);
    const validation = await validatePackage(dirPath);
    if (!validation.passed) {
      return res.status(400).json({ error: 'Package validation failed', validation });
    }
    const packageHash = await computePackageHash(dirPath);
    const { rows } = await pool.query(
      `UPDATE test_papers
       SET status = 'published',
           package_hash = $1,
           validation = $2,
           updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [packageHash, JSON.stringify(validation), id]
    );
    return res.json({ paper: rows[0] });
  } catch (err) {
    console.error('Publish paper error:', err);
    return res.status(500).json({ error: 'Failed to publish test paper' });
  }
}

export async function unpublishPaper(req, res) {
  try {
    const { id } = req.params;
    const { rows } = await pool.query(
      `UPDATE test_papers SET status = 'draft', updated_at = NOW() WHERE id = $1 RETURNING *`,
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Test paper not found' });
    }
    return res.json({ paper: rows[0] });
  } catch (err) {
    console.error('Unpublish paper error:', err);
    return res.status(500).json({ error: 'Failed to unpublish test paper' });
  }
}

export async function getModuleQuestions(req, res) {
  try {
    const { id, module } = req.params;
    const modDir = path.join(TESTS_ROOT, id, module);
    const qFile = module === 'writing' ? 'tasks.json' : 'questions.json';
    const qPath = path.join(modDir, qFile);
    const aPath = path.join(modDir, 'answers.json');

    const questions = JSON.parse(await fs.readFile(qPath, 'utf8'));
    let answers = {};
    try {
      answers = JSON.parse(await fs.readFile(aPath, 'utf8'));
    } catch {
      answers = {};
    }

    return res.json({ questions, answers });
  } catch (err) {
    console.error('Get module questions error:', err);
    return res.status(404).json({ error: 'Module questions not found' });
  }
}

export async function updateModuleQuestion(req, res) {
  try {
    const { id, module, questionId } = req.params;
    const { updatedQuestion, updatedAnswer } = req.body;
    const modDir = path.join(TESTS_ROOT, id, module);
    const qFile = module === 'writing' ? 'tasks.json' : 'questions.json';
    const qPath = path.join(modDir, qFile);
    const aPath = path.join(modDir, 'answers.json');

    const qData = JSON.parse(await fs.readFile(qPath, 'utf8'));
    const list = Array.isArray(qData) ? qData : (qData.questions || qData.tasks || []);
    const idx = list.findIndex((item, i) => String(item.id ?? i + 1) === String(questionId));
    if (idx === -1) {
      return res.status(404).json({ error: 'Question not found' });
    }

    list[idx] = { ...list[idx], ...updatedQuestion };
    if (Array.isArray(qData)) {
      await fs.writeFile(qPath, JSON.stringify(list, null, 2), 'utf8');
    } else if (qData.questions) {
      qData.questions = list;
      await fs.writeFile(qPath, JSON.stringify(qData, null, 2), 'utf8');
    } else if (qData.tasks) {
      qData.tasks = list;
      await fs.writeFile(qPath, JSON.stringify(qData, null, 2), 'utf8');
    }

    if (updatedAnswer !== undefined && module !== 'writing') {
      let aData = {};
      try {
        aData = JSON.parse(await fs.readFile(aPath, 'utf8'));
      } catch {
        aData = {};
      }
      aData[questionId] = updatedAnswer;
      await fs.writeFile(aPath, JSON.stringify(aData, null, 2), 'utf8');
    }

    const packageHash = await computePackageHash(baseDir);
    await pool.query(
      `UPDATE test_papers SET package_hash = $1, updated_at = NOW() WHERE id = $2`,
      [packageHash, id]
    );

    return res.json({ message: 'Question updated in JSON files', question: list[idx] });
  } catch (err) {
    console.error('Update module question error:', err);
    return res.status(500).json({ error: 'Failed to update question' });
  }
}

export async function archivePaper(req, res) {
  try {
    const { id } = req.params;
    const { rows } = await pool.query(
      `UPDATE test_papers SET status = 'archived', updated_at = NOW() WHERE id = $1 RETURNING *`,
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Test paper not found' });
    }
    return res.json({ paper: rows[0] });
  } catch (err) {
    console.error('Archive paper error:', err);
    return res.status(500).json({ error: 'Failed to archive test paper' });
  }
}

export async function bulkLibraryAction(req, res) {
  try {
    const { ids, action, durations } = req.body || {};
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: 'Select at least one test paper' });
    }
    if (!['publish', 'unpublish', 'archive', 'update_durations'].includes(action)) {
      return res.status(400).json({ error: 'Invalid bulk action' });
    }
    if (action === 'update_durations' && (!durations || typeof durations !== 'object')) {
      return res.status(400).json({ error: 'durations object is required' });
    }

    const uniqueIds = [...new Set(ids.map((v) => String(v || '').trim()).filter(Boolean))];
    const succeeded = [];
    const failed = [];

    for (const id of uniqueIds) {
      try {
        const { rows: existing } = await pool.query('SELECT id, name FROM test_papers WHERE id = $1', [id]);
        if (existing.length === 0) {
          failed.push({ id, error: 'Test paper not found' });
          continue;
        }
        const paper = existing[0];

        if (action === 'publish') {
          const dirPath = await resolvePaperDir(id, paper.name || '');
          const validation = await validatePackage(dirPath);
          if (!validation.passed) {
            failed.push({ id, name: paper.name, error: 'Package validation failed' });
            continue;
          }
          const packageHash = await computePackageHash(dirPath);
          const { rows } = await pool.query(
            `UPDATE test_papers
             SET status = 'published', package_hash = $1, validation = $2, updated_at = NOW()
             WHERE id = $3
             RETURNING *`,
            [packageHash, JSON.stringify(validation), id]
          );
          succeeded.push(rows[0]);
        } else if (action === 'unpublish') {
          const { rows } = await pool.query(
            `UPDATE test_papers SET status = 'draft', updated_at = NOW() WHERE id = $1 RETURNING *`,
            [id]
          );
          succeeded.push(rows[0]);
        } else if (action === 'archive') {
          const { rows } = await pool.query(
            `UPDATE test_papers SET status = 'archived', updated_at = NOW() WHERE id = $1 RETURNING *`,
            [id]
          );
          succeeded.push(rows[0]);
        } else if (action === 'update_durations') {
          const dirPath = await resolvePaperDir(id, paper.name || '');
          await updatePackageDurations(dirPath, durations);
          const { rows } = await pool.query(
            `UPDATE test_papers SET updated_at = NOW() WHERE id = $1 RETURNING *`,
            [id]
          );
          succeeded.push(rows[0]);
        }
      } catch (itemErr) {
        failed.push({ id, error: itemErr.message || 'Action failed' });
      }
    }

    return res.json({
      succeeded,
      failed,
      summary: { succeeded: succeeded.length, failed: failed.length },
    });
  } catch (err) {
    console.error('Bulk library action error:', err);
    return res.status(500).json({ error: 'Failed to execute bulk library action' });
  }
}

export async function upsertCorrection(req, res) {
  try {
    const { id, module, questionId } = req.params;
    const { correction } = req.body;
    const { rows } = await pool.query(
      `INSERT INTO question_corrections (test_id, module, question_id, correction_json, updated_by)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (test_id, module, question_id)
       DO UPDATE SET correction_json = EXCLUDED.correction_json, updated_by = EXCLUDED.updated_by, updated_at = NOW()
       RETURNING *`,
      [id, module, questionId, JSON.stringify(correction || {}), req.user.id]
    );
    return res.json({ correction: rows[0] });
  } catch (err) {
    console.error('Upsert correction error:', err);
    return res.status(500).json({ error: 'Failed to save correction' });
  }
}

export async function deleteCorrection(req, res) {
  try {
    const { id, module, questionId } = req.params;
    await pool.query(
      'DELETE FROM question_corrections WHERE test_id = $1 AND module = $2 AND question_id = $3',
      [id, module, questionId]
    );
    return res.json({ message: 'Correction removed' });
  } catch (err) {
    console.error('Delete correction error:', err);
    return res.status(500).json({ error: 'Failed to delete correction' });
  }
}

export async function getPaperBundle(req, res) {
  try {
    const { id } = req.params;
    const { rows: paperRows } = await pool.query(
      'SELECT id, name, level, status FROM test_papers WHERE id = $1',
      [id]
    );
    if (paperRows.length === 0) {
      return res.status(404).json({ error: 'Test paper not found' });
    }
    const paper = paperRows[0];

    if (req.user.role === 'student') {
      const allowedLevels = await getStudentAllowedLevels(req.user.id);
      const canPractice = paper.status === 'published' && allowedLevels.includes(paper.level);
      if (!canPractice) {
        const { rows: assigned } = await pool.query(
          `SELECT 1
           FROM exam_sessions es
           INNER JOIN batch_members bm
             ON bm.batch_id = es.batch_id AND bm.user_id = $1 AND bm.member_role = 'student'
           WHERE es.paper_id = $2
             AND es.status <> 'cancelled'
             AND es.is_active = TRUE
           LIMIT 1`,
          [req.user.id, id]
        );
        if (assigned.length === 0) {
          return res.status(403).json({ error: 'This test paper is not available for your assigned course' });
        }
      }
    }

    const baseDir = await resolvePaperDir(id, paper.name || '');
    const config = await readJsonClean(path.join(baseDir, 'config.json'));
    const declaredSections = Array.isArray(config.sections)
      ? config.sections
      : ['listening', 'reading', 'grammar', 'writing'];

    const fileExists = async (p) => {
      try {
        await fs.access(p);
        return true;
      } catch {
        return false;
      }
    };

    const tryRead = async (rel) => {
      try {
        return await readJsonClean(path.join(baseDir, rel));
      } catch {
        return null;
      }
    };

    const modules = [];
    const payload = { paper, config, modules };

    for (const mod of ['listening', 'reading', 'grammar', 'writing']) {
      if (!declaredSections.includes(mod)) continue;
      if (mod === 'writing') {
        if (await fileExists(path.join(baseDir, 'writing', 'tasks.json'))) {
          modules.push('writing');
          payload.writing = {
            data: await tryRead('writing/tasks.json'),
            answers: (await tryRead('writing/answers.json')) || {},
          };
        }
      } else {
        const hasQ = await fileExists(path.join(baseDir, mod, 'questions.json'));
        const hasA = await fileExists(path.join(baseDir, mod, 'answers.json'));
        if (hasQ && hasA) {
          modules.push(mod);
          payload[mod] = {
            data: await tryRead(`${mod}/questions.json`),
            answers: (await tryRead(`${mod}/answers.json`)) || {},
          };
        }
      }
    }

    const { rows: corrections } = await pool.query(
      'SELECT module, question_id, correction_json FROM question_corrections WHERE test_id = $1',
      [id]
    );
    payload.corrections = corrections;

    return res.json(payload);
  } catch (err) {
    console.error('Get paper bundle error:', err);
    return res.status(404).json({ error: 'Test paper bundle not found' });
  }
}

export async function getModuleBundle(req, res) {
  try {
    const { id, module } = req.params;
    const { rows: existing } = await pool.query('SELECT name FROM test_papers WHERE id = $1', [id]);
    const baseDir = await resolvePaperDir(id, existing[0]?.name || '');
    const config = await readJsonClean(path.join(baseDir, 'config.json'));
    const qFile = module === 'writing' ? 'tasks.json' : 'questions.json';
    const data = await readJsonClean(path.join(baseDir, module, qFile));
    let answers = {};
    try {
      answers = await readJsonClean(path.join(baseDir, module, 'answers.json'));
    } catch {
      answers = {};
    }
    return res.json({ config, data, answers });
  } catch (err) {
    console.error('Get module bundle error:', err);
    return res.status(404).json({ error: 'Module bundle not found' });
  }
}

export async function streamPaperAsset(req, res) {
  try {
    const { id } = req.params;
    const relPath = req.params[0] || '';
    const { rows: existing } = await pool.query('SELECT name FROM test_papers WHERE id = $1', [id]);
    const baseDir = path.resolve(await resolvePaperDir(id, existing[0]?.name || ''));
    const targetPath = path.resolve(baseDir, relPath);
    if (!targetPath.startsWith(baseDir)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    return res.sendFile(targetPath);
  } catch {
    return res.status(404).json({ error: 'Asset not found' });
  }
}

export async function updateModuleSection(req, res) {
  try {
    const { id, module } = req.params;
    const { action, sectionIndex, sectionData } = req.body;
    const { rows: existing } = await pool.query('SELECT name FROM test_papers WHERE id = $1', [id]);
    const baseDir = await resolvePaperDir(id, existing[0]?.name || '');
    const modDir = path.join(baseDir, module);
    const qFile = module === 'writing' ? 'tasks.json' : 'questions.json';
    const qPath = path.join(modDir, qFile);

    const raw = JSON.parse(await fs.readFile(qPath, 'utf8'));
    if (Array.isArray(raw.sections)) {
      if (action === 'remove' && sectionIndex >= 0 && sectionIndex < raw.sections.length) {
        raw.sections.splice(sectionIndex, 1);
      } else if (action === 'update' && sectionIndex >= 0 && sectionIndex < raw.sections.length) {
        raw.sections[sectionIndex] = { ...raw.sections[sectionIndex], ...sectionData };
      }
      await fs.writeFile(qPath, JSON.stringify(raw, null, 2), 'utf8');
    }

    const packageHash = await computePackageHash(baseDir);
    await pool.query('UPDATE test_papers SET package_hash = $1, updated_at = NOW() WHERE id = $2', [
      packageHash,
      id,
    ]);

    return res.json({ message: 'Section updated', data: raw });
  } catch (err) {
    console.error('Update module section error:', err);
    return res.status(500).json({ error: 'Failed to update section' });
  }
}
