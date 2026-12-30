import { pool, withTransaction } from '../../../core/config/db.js';
import { toSqlLikePattern } from '../../../core/utils/searchNormalize.js';

export async function findCategories({ level, search, limit, offset, isPaged }) {
  const conditions = [];
  const params = [];

  if (level) {
    params.push(level);
    conditions.push(`c.level = $${params.length}`);
  }
  if (search) {
    const pattern = toSqlLikePattern(search);
    if (pattern) {
      params.push(pattern);
      conditions.push(
        `(normalize_german_search(c.name) LIKE $${params.length} ESCAPE '\\' OR normalize_german_search(c.level) LIKE $${params.length} ESCAPE '\\')`
      );
    }
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  let total = 0;
  let safePage = 1;
  let pagingSql = '';
  let queryParams = params;

  if (isPaged) {
    const countRes = await pool.query(
      `SELECT COUNT(*)::int AS total FROM test_categories c ${whereClause}`,
      params
    );
    total = countRes.rows[0]?.total || 0;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    safePage = Math.min(offset.page, totalPages);
    const safeOffset = (safePage - 1) * limit;
    pagingSql = `LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    queryParams = [...params, limit, safeOffset];
  }

  const { rows } = await pool.query(
    `SELECT c.*, COUNT(t.id)::int AS test_count
     FROM test_categories c
     LEFT JOIN test_papers t ON t.category_id = c.id
     ${whereClause}
     GROUP BY c.id
     ORDER BY c.level ASC, c.name ASC, c.id ASC
     ${pagingSql}`,
    queryParams
  );

  const levelCountsRes = await pool.query(
    `SELECT level, COUNT(*)::int AS count FROM test_categories GROUP BY level`
  );

  return { rows, total, safePage, levelCounts: levelCountsRes.rows };
}

export async function insertCategory({ level, name, slug }) {
  const { rows } = await pool.query(
    `INSERT INTO test_categories (level, name, slug)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [level, name, slug]
  );
  return rows[0];
}

export async function updateCategoryById(id, { name, slug, level }) {
  const { rows } = await pool.query(
    `UPDATE test_categories
     SET name = COALESCE($1, name),
         slug = COALESCE($2, slug),
         level = COALESCE($3, level)
     WHERE id = $4
     RETURNING *`,
    [name ?? null, slug ?? null, level ?? null, id]
  );
  return rows[0] || null;
}

export async function deleteCategoryById(id) {
  await pool.query('DELETE FROM test_categories WHERE id = $1', [id]);
}

export async function replaceCategoryTestAssignments(categoryId, testIds) {
  await withTransaction(async (client) => {
    await client.query('UPDATE test_papers SET category_id = NULL WHERE category_id = $1', [categoryId]);
    if (testIds.length > 0) {
      await client.query(
        'UPDATE test_papers SET category_id = $1, updated_at = NOW() WHERE id = ANY($2::varchar[])',
        [categoryId, testIds]
      );
    }
  });
}
