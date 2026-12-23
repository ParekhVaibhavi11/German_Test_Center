import { pool } from '../../config/db.js';

export async function listBatches(_req, res) {
  try {
    const { rows } = await pool.query(
      `SELECT b.*,
              COALESCE(
                json_agg(
                  json_build_object(
                    'id', u.id,
                    'name', u.name,
                    'email', u.email,
                    'member_role', bm.member_role
                  )
                ) FILTER (WHERE u.id IS NOT NULL),
                '[]'::json
              ) AS members
       FROM batches b
       LEFT JOIN batch_members bm ON bm.batch_id = b.id
       LEFT JOIN users u ON u.id = bm.user_id
       GROUP BY b.id
       ORDER BY b.created_at DESC`
    );
    return res.json({ batches: rows });
  } catch (err) {
    console.error('List batches error:', err);
    return res.status(500).json({ error: 'Failed to load batches' });
  }
}

export async function createBatch(req, res) {
  try {
    const { name, level = 'A1', description = '', timing = '' } = req.body;
    if (!name || !['A1', 'A2', 'B1'].includes(level)) {
      return res.status(400).json({ error: 'Batch name and valid level (A1, A2, or B1) are required' });
    }
    const { rows } = await pool.query(
      `INSERT INTO batches (name, level, description, timing)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [name.trim(), level, description.trim(), timing.trim() || null]
    );
    return res.status(201).json({ batch: rows[0] });
  } catch (err) {
    console.error('Create batch error:', err);
    return res.status(500).json({ error: 'Failed to create batch' });
  }
}

export async function updateBatch(req, res) {
  try {
    const { id } = req.params;
    const { name, level, description, timing, is_active } = req.body;
    const { rows } = await pool.query(
      `UPDATE batches
       SET name = COALESCE($1, name),
           level = COALESCE($2, level),
           description = COALESCE($3, description),
           timing = COALESCE($4, timing),
           is_active = COALESCE($5, is_active)
       WHERE id = $6
       RETURNING *`,
      [name ?? null, level ?? null, description ?? null, timing ?? null, is_active ?? null, id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Batch not found' });
    }
    return res.json({ batch: rows[0] });
  } catch (err) {
    console.error('Update batch error:', err);
    return res.status(500).json({ error: 'Failed to update batch' });
  }
}

export async function addBatchMember(req, res) {
  try {
    const { id } = req.params;
    const { userId, memberRole = 'student' } = req.body;
    if (!userId || !['student', 'teacher'].includes(memberRole)) {
      return res.status(400).json({ error: 'userId and valid memberRole (student/teacher) required' });
    }
    await pool.query(
      `INSERT INTO batch_members (batch_id, user_id, member_role)
       VALUES ($1, $2, $3)
       ON CONFLICT (batch_id, user_id) DO UPDATE SET member_role = EXCLUDED.member_role`,
      [id, userId, memberRole]
    );
    return res.json({ message: 'Member assigned to batch' });
  } catch (err) {
    console.error('Add batch member error:', err);
    return res.status(500).json({ error: 'Failed to assign member' });
  }
}

export async function removeBatchMember(req, res) {
  try {
    const { id, userId } = req.params;
    await pool.query(
      'DELETE FROM batch_members WHERE batch_id = $1 AND user_id = $2',
      [id, userId]
    );
    return res.json({ message: 'Member removed from batch' });
  } catch (err) {
    console.error('Remove batch member error:', err);
    return res.status(500).json({ error: 'Failed to remove member' });
  }
}
