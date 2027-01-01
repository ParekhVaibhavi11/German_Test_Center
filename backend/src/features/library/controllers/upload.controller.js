import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import multer from 'multer';
import { pool } from '../../../core/config/db.js';
import { TESTS_ROOT, updatePackageDurations, validatePackage } from '../services/packageUtils.js';
import { measurePackageAudioSeconds } from '../services/audioDuration.js';
import { BadRequestError } from '../../../core/errors/AppError.js';

const ALLOWED_EXTENSIONS = new Set([
  '.json',
  '.mp3',
  '.wav',
  '.ogg',
  '.m4a',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.svg',
  '.pdf',
  '.txt',
]);

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { files: 500, fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ext || !ALLOWED_EXTENSIONS.has(ext)) {
      return cb(new BadRequestError(`Unsupported file type: ${ext || 'unknown'}`));
    }
    return cb(null, true);
  },
}).array('files', 500);

function safeRelativePath(encodedName) {
  const parts = String(encodedName || '').split('___').filter(Boolean);
  if (parts.length === 0) return null;
  // Strip top-level folder name if webkitRelativePath included it
  const relParts = parts.length > 1 ? parts.slice(1) : parts;
  for (const p of relParts) {
    if (p === '..' || p === '.' || p.includes('/') || p.includes('\\')) {
      return null;
    }
  }
  return relParts.join('/');
}

export async function uploadTestPackage(req, res) {
  const { id, name, level = 'A1', categoryId, usageMode, replacesTestId, durations } = req.body;
  const files = req.files || [];

  if (!id?.trim() || !name?.trim() || files.length === 0) {
    return res.status(400).json({ error: 'Test ID, name, and package files are required' });
  }

  const cleanId = id.trim().replace(/[^a-zA-Z0-9_-]/g, '-');
  const stagingDir = path.join(TESTS_ROOT, `upload_${crypto.randomUUID()}`);
  const finalDir = path.join(TESTS_ROOT, cleanId);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(17283043)');

    const existing = await client.query('SELECT id FROM test_papers WHERE id = $1', [cleanId]);
    if (existing.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: `Test ID "${cleanId}" already exists` });
    }

    await fs.mkdir(stagingDir, { recursive: true });

    for (const file of files) {
      const rel = safeRelativePath(file.originalname);
      if (!rel) continue;
      const dest = path.join(stagingDir, rel);
      await fs.mkdir(path.dirname(dest), { recursive: true });
      await fs.writeFile(dest, file.buffer);
    }

    if (durations) {
      let parsedDurations = durations;
      if (typeof durations === 'string') {
        try {
          parsedDurations = JSON.parse(durations);
        } catch {
          await client.query('ROLLBACK');
          await fs.rm(stagingDir, { recursive: true, force: true }).catch(() => {});
          return res.status(400).json({ error: 'Invalid durations JSON payload' });
        }
      }
      await updatePackageDurations(stagingDir, parsedDurations);
    }

    const resolvedLevel = ['A1', 'A2', 'B1'].includes(level) ? level : 'A1';
    const rawValidation = await validatePackage(stagingDir, cleanId, cleanId, resolvedLevel);
    const validation = { ...rawValidation, checked_at: new Date().toISOString() };
    const { audioSeconds } = await measurePackageAudioSeconds(stagingDir);

    let resolvedUsageMode = ['practice', 'exam'].includes(usageMode) ? usageMode : null;
    if (!resolvedUsageMode && categoryId) {
      const catRes = await client.query('SELECT slug FROM test_categories WHERE id = $1', [Number(categoryId)]);
      const slug = catRes.rows[0]?.slug || '';
      resolvedUsageMode = ['worksheet', 'b1-worksheet', 'practice-test'].includes(slug) ? 'practice' : 'exam';
    }
    resolvedUsageMode = resolvedUsageMode || 'exam';

    const { rows } = await client.query(
      `INSERT INTO test_papers (id, paper_uid, name, level, category_id, usage_mode, status, validation, audio_seconds, replaces_test_id, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, 'draft', $7, $8, $9, $10)
       RETURNING *`,
      [
        cleanId,
        cleanId,
        name.trim(),
        ['A1', 'A2', 'B1'].includes(level) ? level : 'A1',
        categoryId ? Number(categoryId) : null,
        resolvedUsageMode,
        JSON.stringify(validation),
        audioSeconds ?? 0,
        replacesTestId || null,
        req.user.id,
      ]
    );

    await fs.mkdir(TESTS_ROOT, { recursive: true });
    await fs.rename(stagingDir, finalDir);
    await client.query('COMMIT');

    return res.status(201).json({ paper: rows[0], validation });
  } catch (err) {
    await client.query('ROLLBACK');
    await fs.rm(stagingDir, { recursive: true, force: true }).catch(() => {});
    console.error('Upload test error:', err);
    return res.status(500).json({ error: 'Failed to upload test package' });
  } finally {
    client.release();
  }
}
