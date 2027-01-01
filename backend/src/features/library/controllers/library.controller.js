import fs from 'node:fs/promises';
import path from 'node:path';
import { pool, withTransaction } from '../../../core/config/db.js';
import { TESTS_ROOT, computePackageHash, resolvePaperDir, updatePackageDurations, validatePackage } from '../services/packageUtils.js';
import { measurePackageAudioSeconds } from '../services/audioDuration.js';
import * as library from '../services/library.service.js';
import { NotFoundError } from '../../../core/errors/AppError.js';
import { logger } from '../../../core/utils/logger.js';

// The global production error handler masks 500 messages. Keep these legacy responses.
function readFailure(req, res, message) {
  logger.error('library_read_failed', { requestId: req.id, operation: message });
  return res.status(500).json({ error: message });
}

export async function listLibraryCategories(req, res) {
  try {
    return res.json(await library.listLibraryCategories(req.user, req.query));
  } catch {
    return readFailure(req, res, 'Failed to load categories');
  }
}

export async function listLibrary(req, res) {
  try {
    return res.json(await library.listLibrary(req.user, req.query));
  } catch {
    return readFailure(req, res, 'Failed to load test library');
  }
}

export async function getPaperDetails(req, res) {
  try {
    return res.json(await library.getPaperDetails(req.params.id));
  } catch (error) {
    if (error instanceof NotFoundError) throw error;
    return readFailure(req, res, 'Failed to load paper details');
  }
}

// Shared guard: JSON and metadata edits are only permitted on draft papers.
async function requireDraftPaper(id, db = pool) {
  const { rows } = await db.query('SELECT id, name, status FROM test_papers WHERE id = $1', [id]);
  if (rows.length === 0) {
    return { errorStatus: 404, error: 'Test paper not found' };
  }
  if (rows[0].status !== 'draft') {
    return {
      errorStatus: 409,
      error: 'Published and archived tests are immutable. Use question corrections or create a new draft version.',
    };
  }
  return { paper: rows[0] };
}

export async function updateDraftPaper(req, res) {
  try {
    const { id } = req.params;
    const { rows: existing } = await pool.query('SELECT * FROM test_papers WHERE id = $1', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Test paper not found' });
    }
    const paper = existing[0];
    const { name, level, category_id, usage_mode } = req.body || {};
    const nextName = name?.trim() || null;
    const nextLevel = level ? String(level).trim().toUpperCase() : null;
    const nextCategoryId = category_id !== undefined && category_id !== '' && category_id !== null
      ? Number(category_id)
      : null;
    const nextUsageMode = ['practice', 'exam'].includes(usage_mode) ? usage_mode : null;

    const { rows } = await pool.query(
      `UPDATE test_papers
       SET name = COALESCE($1, name),
           level = COALESCE($2, level),
           category_id = COALESCE($3, category_id),
           usage_mode = COALESCE($4, usage_mode),
           updated_at = NOW()
       WHERE id = $5
       RETURNING *`,
      [nextName, nextLevel, nextCategoryId, nextUsageMode, id]
    );

    try {
      const dirPath = await resolvePaperDir(id, rows[0].name || paper.name || '');
      const cfgPath = path.join(dirPath, 'config.json');
      const rawCfg = await fs.readFile(cfgPath, 'utf8');
      const cfg = JSON.parse(rawCfg.replace(/^\uFEFF/, ''));
      if (nextName) {
        cfg.title = nextName;
        cfg.name = nextName;
      }
      if (nextLevel) cfg.level = nextLevel;
      if (nextCategoryId) {
        const catRes = await pool.query('SELECT slug FROM test_categories WHERE id = $1', [nextCategoryId]);
        if (catRes.rows[0]?.slug) {
          cfg.categorySlug = catRes.rows[0].slug;
        }
      }
      await fs.writeFile(cfgPath, JSON.stringify(cfg, null, 2), 'utf8');
    } catch {
      // Ignore if local package folder or config.json is not writable/present
    }

    return res.json({ paper: rows[0] });
  } catch (err) {
    console.error('Update paper error:', err);
    return res.status(500).json({ error: 'Failed to update test paper' });
  }
}

export async function updatePaperDurations(req, res) {
  try {
    const { id } = req.params;
    const { durations } = req.body || {};
    if (!durations || typeof durations !== 'object') {
      return res.status(400).json({ error: 'durations object is required' });
    }
    const { rows: existing } = await pool.query('SELECT id, name FROM test_papers WHERE id = $1', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Test paper not found' });
    }
    const dirPath = await resolvePaperDir(id, existing[0].name || '');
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
    const { rows: existing } = await pool.query('SELECT * FROM test_papers WHERE id = $1', [id]);
    if (existing.length === 0) return res.status(404).json({ error: 'Test paper not found' });
    const dirPath = await resolvePaperDir(id, existing[0].name);
    const rawValidation = await validatePackage(dirPath, id, existing[0].paper_uid, existing[0].level);
    const validation = { ...rawValidation, checked_at: new Date().toISOString() };
    const { audioSeconds } = await measurePackageAudioSeconds(dirPath);
    if (existing[0].status !== 'draft') return res.json({ paper: existing[0], validation });
    const { rows } = await pool.query(
      `UPDATE test_papers SET validation = $1, audio_seconds = $2, updated_at = NOW() WHERE id = $3 RETURNING *`,
      [JSON.stringify(validation), audioSeconds, id]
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
    const { rows: existing } = await pool.query('SELECT * FROM test_papers WHERE id = $1', [id]);
    if (existing.length === 0) return res.status(404).json({ error: 'Test paper not found' });
    const dirPath = await resolvePaperDir(id, existing[0].name);
    const rawValidation = await validatePackage(dirPath, id, existing[0].paper_uid, existing[0].level);
    const validation = { ...rawValidation, checked_at: new Date().toISOString() };
    if (!validation.passed) {
      const reason = validation.errors?.[0];
      return res.status(400).json({
        error: reason ? `Package validation failed: ${reason}` : 'Package validation failed',
        validation,
      });
    }
    if (existing[0].status === 'published') return res.json({ paper: existing[0] });
    const packageHash = await computePackageHash(dirPath);
    const { audioSeconds } = await measurePackageAudioSeconds(dirPath);
    const { rows } = await pool.query(
      `UPDATE test_papers
       SET status = 'published',
           published_at = COALESCE(published_at, NOW()),
           package_hash = $1,
           validation = $2,
           audio_seconds = $3,
           updated_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [packageHash, JSON.stringify(validation), audioSeconds, id]
    );
    return res.json({ paper: rows[0] });
  } catch (err) {
    console.error('Publish paper error:', err);
    return res.status(500).json({ error: 'Failed to publish test paper' });
  }
}

async function countPaperUsage(id, db = pool) {
  const [{ rows: sessionRows }, { rows: attemptRows }] = await Promise.all([
    db.query('SELECT COUNT(*)::int AS count FROM exam_sessions WHERE paper_id = $1', [id]),
    db.query('SELECT COUNT(*)::int AS count FROM attempts WHERE paper_id = $1', [id]),
  ]);
  return {
    sessionCount: sessionRows[0]?.count || 0,
    attemptCount: attemptRows[0]?.count || 0,
  };
}

export async function unpublishPaper(req, res) {
  try {
    const { id } = req.params;
    const { rows: existing } = await pool.query('SELECT * FROM test_papers WHERE id = $1', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Test paper not found' });
    }
    if (existing[0].status === 'draft') {
      return res.json({ paper: existing[0] });
    }
    if (existing[0].status === 'published') {
      const { sessionCount, attemptCount } = await countPaperUsage(id);
      if (sessionCount > 0 || attemptCount > 0) {
        return res.status(409).json({
          error: `Cannot unpublish: used in ${sessionCount} exam session(s) and ${attemptCount} student attempt(s). Archive it instead.`,
        });
      }
    }
    const { rows } = await pool.query(
      `UPDATE test_papers SET status = 'draft', updated_at = NOW() WHERE id = $1 RETURNING *`,
      [id]
    );
    return res.json({ paper: rows[0] });
  } catch (err) {
    console.error('Unpublish paper error:', err);
    return res.status(500).json({ error: 'Failed to unpublish test paper' });
  }
}

export async function unarchivePaper(req, res) {
  try {
    const { id } = req.params;
    const { rows: existing } = await pool.query('SELECT * FROM test_papers WHERE id = $1', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Test paper not found' });
    }
    if (existing[0].status === 'published') {
      return res.status(409).json({ error: 'Published papers must be unpublished rather than unarchived.' });
    }
    if (existing[0].status === 'draft') {
      return res.json({ paper: existing[0] });
    }
    const { rows } = await pool.query(
      `UPDATE test_papers SET status = 'draft', updated_at = NOW() WHERE id = $1 RETURNING *`,
      [id]
    );
    return res.json({ paper: rows[0] });
  } catch (err) {
    console.error('Unarchive paper error:', err);
    return res.status(500).json({ error: 'Failed to unarchive test paper' });
  }
}

async function deletePaperRecord(id) {
  const outcome = await withTransaction(async (client) => {
    const { rows: existing } = await client.query('SELECT * FROM test_papers WHERE id = $1', [id]);
    if (existing.length === 0) {
      return { statusCode: 404, error: 'Test paper not found' };
    }
    const paper = existing[0];
    if (paper.status === 'published') {
      return {
        statusCode: 409,
        name: paper.name,
        error: 'Published papers cannot be deleted directly. Unpublish or archive it first.',
      };
    }

    const { rows: sessionRows } = await client.query(
      'SELECT COUNT(*)::int AS count FROM exam_sessions WHERE paper_id = $1',
      [id]
    );
    const { rows: attemptRows } = await client.query(
      'SELECT COUNT(*)::int AS count FROM attempts WHERE paper_id = $1',
      [id]
    );
    const sessionCount = sessionRows[0]?.count || 0;
    const attemptCount = attemptRows[0]?.count || 0;
    if (sessionCount > 0 || attemptCount > 0) {
      return {
        statusCode: 409,
        name: paper.name,
        error: `Cannot permanently delete: used in ${sessionCount} exam session(s) and ${attemptCount} student attempt(s). Keep it archived instead.`,
      };
    }

    await client.query('DELETE FROM test_papers WHERE id = $1', [id]);
    const { rows: remainingRefs } = await client.query(
      'SELECT COUNT(*)::int AS count FROM test_papers WHERE paper_uid = $1',
      [paper.paper_uid || id]
    );
    return {
      deleted: true,
      paper,
      canRemoveDir: (remainingRefs[0]?.count || 0) === 0,
    };
  });

  if (outcome.deleted && outcome.canRemoveDir) {
    try {
      const dirPath = await resolvePaperDir(id, outcome.paper.name || '');
      const normalizedRoot = path.resolve(TESTS_ROOT);
      const normalizedDir = path.resolve(dirPath);
      if (normalizedDir.startsWith(normalizedRoot + path.sep) && path.basename(normalizedDir) === id) {
        await fs.rm(normalizedDir, { recursive: true, force: true });
      }
    } catch {
      // ignore disk cleanup errors after DB deletion
    }
  }
  return outcome;
}

export async function deletePaper(req, res) {
  try {
    const result = await deletePaperRecord(req.params.id);
    if (!result.deleted) {
      return res.status(result.statusCode || 400).json({ error: result.error });
    }
    return res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    console.error('Delete paper error:', err);
    return res.status(500).json({ error: 'Failed to permanently delete test paper' });
  }
}

export async function getModuleQuestions(req, res) {
  return res.json(await library.getModuleQuestions(req.params.id, req.params.module));
}

export async function updateModuleQuestion(req, res) {
  try {
    const { id, module, questionId } = req.params;
    const guard = await requireDraftPaper(id);
    if (guard.error) {
      return res.status(guard.errorStatus).json({ error: guard.error });
    }
    const { updatedQuestion, updatedAnswer } = req.body;
    const baseDir = await resolvePaperDir(id, guard.paper.name || '');
    const modDir = path.join(baseDir, module);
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
      `UPDATE test_papers SET package_hash = $1, updated_at = NOW() WHERE id = $2 AND status = 'draft'`,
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
    if (!['publish', 'unpublish', 'archive', 'unarchive', 'delete', 'update_durations'].includes(action)) {
      return res.status(400).json({ error: 'Invalid bulk action' });
    }
    if (action === 'delete' && req.user?.role !== 'admin') {
      return res.status(403).json({ error: 'Only admins can permanently delete test papers' });
    }
    if (action === 'update_durations' && (!durations || typeof durations !== 'object')) {
      return res.status(400).json({ error: 'durations object is required' });
    }

    const uniqueIds = [...new Set(ids.map((v) => String(v || '').trim()).filter(Boolean))];
    const succeeded = [];
    const failed = [];

    for (const id of uniqueIds) {
      let paperName = '';
      try {
        if (action === 'delete') {
          const del = await deletePaperRecord(id);
          if (!del.deleted) {
            failed.push({ id, name: del.name || undefined, error: del.error });
          } else {
            succeeded.push(del.paper);
          }
          continue;
        }

        const { rows: existing } = await pool.query('SELECT * FROM test_papers WHERE id = $1', [id]);
        if (existing.length === 0) {
          failed.push({ id, error: 'Test paper not found' });
          continue;
        }
        const paper = existing[0];
        paperName = paper.name || '';

        if (action === 'publish') {
          const dirPath = await resolvePaperDir(id, paper.name || '');
          const rawValidation = await validatePackage(dirPath, id, paper.paper_uid, paper.level);
          const validation = { ...rawValidation, checked_at: new Date().toISOString() };
          if (!validation.passed) {
            const reason = validation.errors?.[0];
            failed.push({
              id,
              name: paper.name,
              error: reason ? `Package validation failed: ${reason}` : 'Package validation failed',
              validation,
            });
            continue;
          }
          if (paper.status === 'published') {
            succeeded.push(paper);
            continue;
          }
          const packageHash = await computePackageHash(dirPath);
          const { audioSeconds } = await measurePackageAudioSeconds(dirPath);
          const { rows } = await pool.query(
            `UPDATE test_papers
             SET status = 'published', published_at = COALESCE(published_at, NOW()), package_hash = $1, validation = $2, audio_seconds = $3, updated_at = NOW()
             WHERE id = $4
             RETURNING *`,
            [packageHash, JSON.stringify(validation), audioSeconds, id]
          );
          succeeded.push(rows[0]);
        } else if (action === 'unpublish') {
          if (paper.status === 'draft') {
            succeeded.push(paper);
            continue;
          }
          if (paper.status === 'published') {
            const { sessionCount, attemptCount } = await countPaperUsage(id);
            if (sessionCount > 0 || attemptCount > 0) {
              failed.push({
                id,
                name: paper.name,
                error: `Cannot unpublish: used in ${sessionCount} exam session(s) and ${attemptCount} student attempt(s). Archive it instead.`,
              });
              continue;
            }
          }
          const { rows } = await pool.query(
            `UPDATE test_papers SET status = 'draft', updated_at = NOW() WHERE id = $1 RETURNING *`,
            [id]
          );
          succeeded.push(rows[0]);
        } else if (action === 'unarchive') {
          if (paper.status === 'published') {
            failed.push({
              id,
              name: paper.name,
              error: 'Published papers must be unpublished rather than unarchived.',
            });
            continue;
          }
          if (paper.status === 'draft') {
            succeeded.push(paper);
            continue;
          }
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
          if (paper.status !== 'draft') {
            failed.push({ id, name: paper.name, error: 'Only draft papers can have durations edited' });
            continue;
          }
          const dirPath = await resolvePaperDir(id, paper.name || '');
          await updatePackageDurations(dirPath, durations);
          const { rows } = await pool.query(
            `UPDATE test_papers SET updated_at = NOW() WHERE id = $1 AND status = 'draft' RETURNING *`,
            [id]
          );
          succeeded.push(rows[0]);
        }
      } catch (itemErr) {
        failed.push({ id, name: paperName || undefined, error: itemErr.message || 'Action failed' });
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
  const { id, module, questionId } = req.params;
  const { correction } = req.body || {};
  return res.json(await library.saveCorrection(req.user, id, module, questionId, correction));
}

export async function deleteCorrection(req, res) {
  const { id, module, questionId } = req.params;
  return res.json(await library.removeCorrection(id, module, questionId));
}

export async function getPaperBundle(req, res) {
  return res.json(await library.getPaperBundle(req.user, req.params.id));
}

export async function getModuleBundle(req, res) {
  return res.json(await library.getModuleBundle(req.params.id, req.params.module));
}

export async function streamPaperAsset(req, res) {
  try {
    const { id } = req.params;
    const relPath = req.params[0] || '';
    const paper = await library.accessiblePaper(req.user, id);
    if (!/^(?:assets|listening)\/[^\\]+\.(?:png|jpe?g|webp|gif|mp3|wav|ogg|m4a)$/i.test(relPath)
        || relPath.split('/').includes('..')) return res.status(403).json({ error: 'Forbidden' });
    const baseDir = await fs.realpath(await resolvePaperDir(id, paper.name));
    const targetPath = await fs.realpath(path.resolve(baseDir, relPath));
    if (!targetPath.startsWith(baseDir + path.sep)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    return res.sendFile(targetPath, { headers: { 'Cache-Control': 'private, max-age=0' } });
  } catch {
    return res.status(404).json({ error: 'Asset not found' });
  }
}

export async function updateModuleSection(req, res) {
  try {
    const { id, module } = req.params;
    const guard = await requireDraftPaper(id);
    if (guard.error) {
      return res.status(guard.errorStatus).json({ error: guard.error });
    }
    const { action, sectionIndex, sectionData } = req.body;
    const baseDir = await resolvePaperDir(id, guard.paper.name || '');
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
    await pool.query("UPDATE test_papers SET package_hash = $1, updated_at = NOW() WHERE id = $2 AND status = 'draft'", [
      packageHash,
      id,
    ]);

    return res.json({ message: 'Section updated', data: raw });
  } catch (err) {
    console.error('Update module section error:', err);
    return res.status(500).json({ error: 'Failed to update section' });
  }
}
