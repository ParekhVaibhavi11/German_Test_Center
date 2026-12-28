import { pool } from '../../../core/config/db.js';
import { buildPaginatedResponse, parseListParams } from '../../../core/utils/pagination.js';
import { toSqlLikePattern } from '../../../core/utils/searchNormalize.js';

function toSlug(name) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export async function listCategories(req, res) {
  try {
    const { search, page, limit, isPaged } = parseListParams(req.query);
    const level = req.query.level && req.query.level !== 'all' ? String(req.query.level).trim().toUpperCase() : '';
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
      safePage = Math.min(page, totalPages);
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
    const countsByLevel = Object.fromEntries(levelCountsRes.rows.map((r) => [r.level, r.count]));
    const allCount = Object.values(countsByLevel).reduce((sum, n) => sum + Number(n || 0), 0);
    const counts = { all: allCount, ...countsByLevel };

    if (isPaged) {
      return res.json(
        buildPaginatedResponse('categories', rows, {
          page: safePage,
          limit,
          total,
          extra: { counts },
        })
      );
    }

    return res.json({ data: rows, categories: rows, counts });
  } catch (err) {
    console.error('List categories error:', err);
    return res.status(500).json({ error: 'Failed to load categories' });
  }
}

export async function createCategory(req, res) {
  try {
    const { level, name } = req.body;
    if (!level?.trim() || !name?.trim()) {
      return res.status(400).json({ error: 'Level and category name are required' });
    }
    const slug = toSlug(name);
    const { rows } = await pool.query(
      `INSERT INTO test_categories (level, name, slug)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [level.trim().toUpperCase(), name.trim(), slug]
    );
    return res.status(201).json({ category: rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Category already exists for this level' });
    }
    console.error('Create category error:', err);
    return res.status(500).json({ error: 'Failed to create category' });
  }
}

export async function updateCategory(req, res) {
  try {
    const { id } = req.params;
    const { name, level } = req.body;
    const slug = name ? toSlug(name) : null;
    const { rows } = await pool.query(
      `UPDATE test_categories
       SET name = COALESCE($1, name),
           slug = COALESCE($2, slug),
           level = COALESCE($3, level)
       WHERE id = $4
       RETURNING *`,
      [name?.trim() ?? null, slug, level ?? null, id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }
    return res.json({ category: rows[0] });
  } catch (err) {
    console.error('Update category error:', err);
    return res.status(500).json({ error: 'Failed to update category' });
  }
}

export async function deleteCategory(req, res) {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM test_categories WHERE id = $1', [id]);
    return res.json({ message: 'Category deleted' });
  } catch (err) {
    console.error('Delete category error:', err);
    return res.status(500).json({ error: 'Failed to delete category' });
  }
}

export async function assignCategoryTests(req, res) {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { testIds = [] } = req.body;
    await client.query('BEGIN');
    await client.query('UPDATE test_papers SET category_id = NULL WHERE category_id = $1', [id]);
    if (Array.isArray(testIds) && testIds.length > 0) {
      await client.query(
        'UPDATE test_papers SET category_id = $1, updated_at = NOW() WHERE id = ANY($2::varchar[])',
        [id, testIds]
      );
    }
    await client.query('COMMIT');
    return res.json({ message: 'Tests assigned to category' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Assign category tests error:', err);
    return res.status(500).json({ error: 'Failed to assign tests' });
  } finally {
    client.release();
  }
}
