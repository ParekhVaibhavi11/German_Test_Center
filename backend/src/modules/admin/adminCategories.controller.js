import { pool } from '../../config/db.js';

function toSlug(name) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export async function listCategories(_req, res) {
  try {
    const { rows } = await pool.query(
      `SELECT c.*, COUNT(t.id)::int AS test_count
       FROM test_categories c
       LEFT JOIN tests t ON t.category_id = c.id
       GROUP BY c.id
       ORDER BY c.level ASC, c.id ASC`
    );
    return res.json({ categories: rows });
  } catch (err) {
    console.error('List categories error:', err);
    return res.status(500).json({ error: 'Failed to load categories' });
  }
}

export async function createCategory(req, res) {
  try {
    const { level, name } = req.body;
    if (!['A1', 'A2'].includes(level) || !name?.trim()) {
      return res.status(400).json({ error: 'Valid level (A1/A2) and category name are required' });
    }
    const slug = toSlug(name);
    const { rows } = await pool.query(
      `INSERT INTO test_categories (level, name, slug)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [level, name.trim(), slug]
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
