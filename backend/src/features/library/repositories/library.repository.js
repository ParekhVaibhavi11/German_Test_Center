import { pool } from '../../../core/config/db.js';
import { toSqlLikePattern } from '../../../core/utils/searchNormalize.js';

export async function getCourseLevels(userId) {
  const { rows } = await pool.query(
    'SELECT course_levels, course_level FROM users WHERE id = $1',
    [userId]
  );
  const row = rows[0];
  if (!row) return [];
  if (Array.isArray(row.course_levels) && row.course_levels.length > 0) {
    return row.course_levels;
  }
  return row.course_level ? [row.course_level] : [];
}

export async function listBatchLevels(userId) {
  const { rows } = await pool.query(
    `SELECT DISTINCT lvl AS level
     FROM (
       SELECT b.level AS lvl
       FROM batches b
       INNER JOIN batch_members bm ON bm.batch_id = b.id
       WHERE bm.user_id = $1
         AND bm.member_role = 'student'
         AND b.is_active = TRUE
         AND b.level IS NOT NULL
       UNION
       SELECT bc.level AS lvl
       FROM batch_courses bc
       INNER JOIN batches b ON b.id = bc.batch_id
       INNER JOIN batch_members bm ON bm.batch_id = b.id
       WHERE bm.user_id = $1
         AND bm.member_role = 'student'
         AND b.is_active = TRUE
     ) levels`,
    [userId]
  );
  return rows.map((row) => row.level);
}

export async function listCategories(allowedLevels, level) {
  const params = [];
  const conditions = [];
  if (allowedLevels) {
    params.push(allowedLevels);
    conditions.push(`level = ANY($${params.length}::text[])`);
  }
  if (level) {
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
  return rows;
}

export async function listPapers(
  allowedLevels,
  { status, level, categoryId, type, usage, q, search, page = 1, limit = 25, isPaged = false }
) {
  const conditions = [];
  const params = [];

  if (allowedLevels) {
    conditions.push(`tp.status = 'published'`);
    conditions.push(`tp.usage_mode = 'practice'`);
    params.push(allowedLevels);
    conditions.push(`tp.level = ANY($${params.length}::text[])`);
  } else if (status && ['draft', 'published', 'archived'].includes(status)) {
    params.push(status);
    conditions.push(`tp.status = $${params.length}`);
  }

  if (level) {
    params.push(level);
    conditions.push(`tp.level = $${params.length}`);
  }

  if (categoryId) {
    params.push(Number(categoryId));
    conditions.push(`tp.category_id = $${params.length}`);
  }

  if (type && ['Full Test', 'Unit Test', 'Worksheet'].includes(type)) {
    params.push(type);
    conditions.push(`tc.name = $${params.length}`);
  }

  if (usage && ['practice', 'exam'].includes(usage)) {
    params.push(usage);
    conditions.push(`tp.usage_mode = $${params.length}`);
  }

  const term = String(search ?? q ?? '').trim();
  if (term) {
    const pattern = toSqlLikePattern(term);
    if (pattern) {
      params.push(pattern);
      conditions.push(
        `(normalize_german_search(tp.name) LIKE $${params.length} ESCAPE '\\' OR normalize_german_search(tp.id) LIKE $${params.length} ESCAPE '\\')`
      );
    }
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  let total = 0;
  let safePage = 1;
  let queryParams = params;
  let pagingSql = '';

  if (isPaged) {
    const countRes = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM test_papers tp
       LEFT JOIN test_categories tc ON tc.id = tp.category_id
       ${whereClause}`,
      params
    );
    total = countRes.rows[0]?.total || 0;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    safePage = Math.min(Math.max(1, page), totalPages);
    const safeOffset = (safePage - 1) * limit;
    pagingSql = `LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    queryParams = [...params, limit, safeOffset];
  }

  const { rows } = await pool.query(
    `SELECT tp.*,
            tc.name AS category_name,
            tc.slug AS category_slug,
            u.name AS created_by_name,
            (SELECT COUNT(*)::int FROM exam_sessions es WHERE es.paper_id = tp.id) AS session_count,
            (SELECT COUNT(*)::int FROM attempts a WHERE a.paper_id = tp.id) AS attempt_count,
            (SELECT r.id FROM test_papers r
             WHERE r.replaces_test_id = tp.id
             ORDER BY r.content_version DESC, r.created_at DESC
             LIMIT 1) AS replaced_by_id
     FROM test_papers tp
     LEFT JOIN test_categories tc ON tc.id = tp.category_id
     LEFT JOIN users u ON u.id = tp.created_by
     ${whereClause}
     ORDER BY tp.updated_at DESC, tp.id ASC
     ${pagingSql}`,
    queryParams
  );
  return { rows, total: isPaged ? total : rows.length, page: safePage, limit };
}

export async function getCounts() {
  const { rows } = await pool.query(
    `SELECT
       COUNT(*)::int AS all,
       COUNT(*) FILTER (WHERE status = 'draft')::int AS draft,
       COUNT(*) FILTER (WHERE status = 'published')::int AS published,
       COUNT(*) FILTER (WHERE status = 'archived')::int AS archived
     FROM test_papers`
  );
  return rows[0];
}

export async function getDetails(id) {
  const { rows } = await pool.query(
    `SELECT tp.*,
            tc.name AS category_name,
            tc.slug AS category_slug,
            u.name AS created_by_name,
            orig.name AS replaces_test_name,
            (SELECT COUNT(*)::int FROM exam_sessions es WHERE es.paper_id = tp.id) AS session_count,
            (SELECT COUNT(*)::int FROM attempts a WHERE a.paper_id = tp.id) AS attempt_count
     FROM test_papers tp
     LEFT JOIN test_categories tc ON tc.id = tp.category_id
     LEFT JOIN users u ON u.id = tp.created_by
     LEFT JOIN test_papers orig ON orig.id = tp.replaces_test_id
     WHERE tp.id = $1`,
    [id]
  );
  return rows[0];
}

export async function getReplacements(id) {
  const { rows } = await pool.query(
    `SELECT id, name, status, content_version, package_hash, created_at
     FROM test_papers
     WHERE replaces_test_id = $1
     ORDER BY content_version DESC, created_at DESC`,
    [id]
  );
  return rows;
}

export async function getVersionHistory(paperUid) {
  const { rows } = await pool.query(
    `SELECT id, name, status, content_version, package_hash, replaces_test_id, created_at
     FROM test_papers
     WHERE paper_uid = $1
     ORDER BY content_version DESC, created_at DESC`,
    [paperUid]
  );
  return rows;
}

export async function getCorrections(id) {
  const { rows } = await pool.query(
    `SELECT qc.*, u.name AS updated_by_name, u.role AS updated_by_role
     FROM question_corrections qc
     LEFT JOIN users u ON u.id = qc.updated_by
     WHERE qc.test_id = $1
     ORDER BY qc.updated_at DESC`,
    [id]
  );
  return rows;
}

export async function getPaper(id) {
  const { rows } = await pool.query(
    `SELECT tp.id, tp.name, tp.level, tp.status, tp.usage_mode, tc.slug AS category_slug
     FROM test_papers tp
     LEFT JOIN test_categories tc ON tc.id = tp.category_id
     WHERE tp.id = $1`,
    [id]
  );
  return rows[0];
}

export async function hasAssignment(userId, id) {
  const { rows } = await pool.query(
    `SELECT 1
     FROM exam_sessions es
     INNER JOIN batch_members bm
       ON bm.batch_id = es.batch_id AND bm.user_id = $1 AND bm.member_role = 'student'
     WHERE es.paper_id = $2
       AND es.status <> 'cancelled'
       AND es.is_active = TRUE
     LIMIT 1`,
    [userId, id]
  );
  return rows.length > 0;
}

export async function getBundleCorrections(id) {
  const { rows } = await pool.query(
    'SELECT module, question_id, correction_json FROM question_corrections WHERE test_id = $1',
    [id]
  );
  return rows;
}

export async function getPaperName(id) {
  const { rows } = await pool.query('SELECT name FROM test_papers WHERE id = $1', [id]);
  return rows[0]?.name || '';
}

export async function upsertCorrection(id, module, questionId, correctionJson, updatedBy) {
  const { rows } = await pool.query(
    `INSERT INTO question_corrections (test_id, module, question_id, correction_json, updated_by)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (test_id, module, question_id)
     DO UPDATE SET correction_json = EXCLUDED.correction_json, updated_by = EXCLUDED.updated_by, updated_at = NOW()
     RETURNING *`,
    [id, module, questionId, JSON.stringify(correctionJson || {}), updatedBy]
  );
  return rows[0];
}

export async function deleteCorrection(id, module, questionId) {
  await pool.query(
    'DELETE FROM question_corrections WHERE test_id = $1 AND module = $2 AND question_id = $3',
    [id, module, questionId]
  );
}
