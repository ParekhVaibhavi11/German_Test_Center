import bcrypt from 'bcryptjs';
import { pool } from '../../config/db.js';

export async function listUsers(req, res) {
  try {
    const { role, status, batchId, q } = req.query;
    const conditions = [];
    const params = [];

    if (role) {
      params.push(role);
      conditions.push(`u.role = $${params.length}`);
    }
    if (status) {
      params.push(status);
      conditions.push(`u.status = $${params.length}`);
    }
    if (batchId) {
      params.push(Number(batchId));
      conditions.push(
        `EXISTS (SELECT 1 FROM batch_members bm2 WHERE bm2.user_id = u.id AND bm2.batch_id = $${params.length})`
      );
    }
    if (q) {
      params.push(`%${q.trim().toLowerCase()}%`);
      conditions.push(
        `(LOWER(u.name) LIKE $${params.length} OR LOWER(u.email) LIKE $${params.length} OR LOWER(COALESCE(u.username, '')) LIKE $${params.length})`
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const { rows } = await pool.query(
      `SELECT u.id, u.username, u.name, u.email, u.mobile, u.qualification,
              u.role, u.status, u.is_verified, u.created_at, u.updated_at,
              COALESCE(
                json_agg(json_build_object('id', b.id, 'name', b.name, 'level', b.level))
                FILTER (WHERE b.id IS NOT NULL),
                '[]'::json
              ) AS batches
       FROM users u
       LEFT JOIN batch_members bm ON bm.user_id = u.id
       LEFT JOIN batches b ON b.id = bm.batch_id
       ${whereClause}
       GROUP BY u.id
       ORDER BY
         CASE WHEN u.status = 'pending' THEN 0 ELSE 1 END,
         u.created_at DESC`,
      params
    );

    return res.json({ users: rows });
  } catch (err) {
    console.error('List users error:', err);
    return res.status(500).json({ error: 'Failed to load users' });
  }
}

export async function createUser(req, res) {
  try {
    const { username, name, email, mobile, qualification, password, role = 'student', status = 'approved' } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername = username ? username.trim().toLowerCase() : normalizedEmail.split('@')[0];

    const existing = await pool.query(
      'SELECT id FROM users WHERE email = $1 OR username = $2',
      [normalizedEmail, normalizedUsername]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Email or username already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      `INSERT INTO users (username, name, email, mobile, qualification, password_hash, role, status, is_verified)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE)
       RETURNING id, username, name, email, mobile, qualification, role, status, is_verified, created_at`,
      [normalizedUsername, name.trim(), normalizedEmail, mobile || null, qualification || null, passwordHash, role, status]
    );

    return res.status(201).json({ user: rows[0] });
  } catch (err) {
    console.error('Create user error:', err);
    return res.status(500).json({ error: 'Failed to create user' });
  }
}

export async function updateUserStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!['pending', 'approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const { rows } = await pool.query(
      `UPDATE users SET status = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING id, username, name, email, role, status`,
      [status, id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.json({ user: rows[0] });
  } catch (err) {
    console.error('Update user status error:', err);
    return res.status(500).json({ error: 'Failed to update user status' });
  }
}

export async function updateUserRole(req, res) {
  try {
    const { id } = req.params;
    const { role } = req.body;
    if (!['student', 'teacher', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    const { rows } = await pool.query(
      `UPDATE users SET role = $1, status = 'approved', updated_at = NOW()
       WHERE id = $2
       RETURNING id, username, name, email, role, status`,
      [role, id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.json({ user: rows[0] });
  } catch (err) {
    console.error('Update user role error:', err);
    return res.status(500).json({ error: 'Failed to update user role' });
  }
}
