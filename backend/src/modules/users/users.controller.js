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
              u.role, u.course_level, u.status, u.is_verified, u.created_at, u.updated_at,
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
    const { username, name, email, mobile, qualification, password, role = 'student', status = 'approved', courseLevel } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }
    const normalizedCourseLevel =
      courseLevel && ['A1', 'A2', 'B1'].includes(courseLevel) ? courseLevel : null;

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
      `INSERT INTO users (username, name, email, mobile, qualification, password_hash, role, course_level, status, is_verified)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, TRUE)
       RETURNING id, username, name, email, mobile, qualification, role, course_level, status, is_verified, created_at`,
      [normalizedUsername, name.trim(), normalizedEmail, mobile || null, qualification || null, passwordHash, role, normalizedCourseLevel, status]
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
    const { status, courseLevel } = req.body;
    if (!['pending', 'approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    if (courseLevel !== undefined && courseLevel !== null && courseLevel !== '' && !['A1', 'A2', 'B1'].includes(courseLevel)) {
      return res.status(400).json({ error: 'Invalid course level (must be A1, A2, or B1)' });
    }
    const updateCourse = courseLevel !== undefined;
    const normalizedCourseLevel =
      courseLevel && ['A1', 'A2', 'B1'].includes(courseLevel) ? courseLevel : null;

    const { rows } = await pool.query(
      `UPDATE users
       SET status = $1,
           course_level = CASE WHEN $2::boolean THEN $3 ELSE course_level END,
           updated_at = NOW()
       WHERE id = $4
       RETURNING id, username, name, email, role, course_level, status`,
      [status, updateCourse, normalizedCourseLevel, id]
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

export async function updateUser(req, res) {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { name, username, email, mobile, qualification, address, subject, role, status, batchIds, courseLevel } = req.body;
    if (courseLevel !== undefined && courseLevel !== null && courseLevel !== '' && !['A1', 'A2', 'B1'].includes(courseLevel)) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Invalid course level (must be A1, A2, or B1)' });
    }
    const updateCourse = courseLevel !== undefined;
    const normalizedCourseLevel =
      courseLevel && ['A1', 'A2', 'B1'].includes(courseLevel) ? courseLevel : null;

    await client.query('BEGIN');
    const { rows } = await client.query(
      `UPDATE users
       SET name = COALESCE($1, name),
           username = COALESCE($2, username),
           email = COALESCE($3, email),
           mobile = COALESCE($4, mobile),
           qualification = COALESCE($5, qualification),
           address = COALESCE($6, address),
           subject = COALESCE($7, subject),
           role = COALESCE($8, role),
           status = COALESCE($9, status),
           course_level = CASE WHEN $10::boolean THEN $11 ELSE course_level END,
           updated_at = NOW()
       WHERE id = $12
       RETURNING id, username, name, email, mobile, qualification, address, subject, role, course_level, status`,
      [
        name?.trim() || null,
        username?.trim() ? username.trim().toLowerCase() : null,
        email?.trim() ? email.trim().toLowerCase() : null,
        mobile || null,
        qualification || null,
        address || null,
        subject || null,
        role || null,
        status || null,
        updateCourse,
        normalizedCourseLevel,
        id,
      ]
    );

    if (rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'User not found' });
    }

    if (Array.isArray(batchIds)) {
      const memberRole = rows[0].role === 'teacher' ? 'teacher' : 'student';
      const uniqueBatchIds = [...new Set(batchIds.map(Number).filter(Boolean))];
      await client.query('DELETE FROM batch_members WHERE user_id = $1', [id]);
      for (const bId of uniqueBatchIds) {
        await client.query(
          `INSERT INTO batch_members (batch_id, user_id, member_role)
           VALUES ($1, $2, $3)
           ON CONFLICT (batch_id, user_id) DO UPDATE SET member_role = EXCLUDED.member_role`,
          [bId, id, memberRole]
        );
      }
    }

    await client.query('COMMIT');
    return res.json({ user: rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Email or username already in use' });
    }
    console.error('Update user error:', err);
    return res.status(500).json({ error: 'Failed to update user' });
  } finally {
    client.release();
  }
}
