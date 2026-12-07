import path from 'node:path';
import { pool } from '../../config/db.js';
import { TESTS_ROOT, computePackageHash, validatePackage } from './packageUtils.js';

export async function listLibrary(req, res) {
  try {
    const { status, level, categoryId, q } = req.query;
    const isStudent = req.user.role === 'student';

    const conditions = [];
    const params = [];

    if (isStudent) {
      conditions.push(`tp.status = 'published'`);
    } else if (status && ['draft', 'published', 'archived'].includes(status)) {
      params.push(status);
      conditions.push(`tp.status = $${params.length}`);
    }

    if (level && ['A1', 'A2'].includes(level)) {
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

    const countsRes = await pool.query(
      `SELECT
         COUNT(*)::int AS all,
         COUNT(*) FILTER (WHERE status = 'draft')::int AS draft,
         COUNT(*) FILTER (WHERE status = 'published')::int AS published,
         COUNT(*) FILTER (WHERE status = 'archived')::int AS archived
       FROM test_papers`
    );

    return res.json({
      papers: rows,
      counts: countsRes.rows[0],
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
    return res.json({ paper: rows[0], corrections: corrections.rows });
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

export async function validatePaper(req, res) {
  try {
    const { id } = req.params;
    const validation = await validatePackage(path.join(TESTS_ROOT, id));
    const { rows } = await pool.query(
      `UPDATE test_papers SET validation = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
      [JSON.stringify(validation), id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Test paper not found' });
    }
    return res.json({ paper: rows[0], validation });
  } catch (err) {
    console.error('Validate paper error:', err);
    return res.status(500).json({ error: 'Failed to validate package' });
  }
}

export async function publishPaper(req, res) {
  try {
    const { id } = req.params;
    const dirPath = path.join(TESTS_ROOT, id);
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
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Test paper not found' });
    }
    return res.json({ paper: rows[0] });
  } catch (err) {
    console.error('Publish paper error:', err);
    return res.status(500).json({ error: 'Failed to publish test paper' });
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
