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
      if (!status) {
        conditions.push(`u.status <> 'pending'`);
      }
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
              u.address, u.subject, u.role, u.course_level, u.status, u.is_verified,
              u.branch_id, br.name AS branch_name,
              COALESCE(
                (SELECT array_agg(tb.branch_id) FROM teacher_branches tb WHERE tb.user_id = u.id),
                ARRAY[]::integer[]
              ) AS authorized_branch_ids,
              u.role_change_reason, u.role_changed_at, u.created_at, u.updated_at,
              COALESCE(
                json_agg(json_build_object('id', b.id, 'name', b.name, 'level', b.level))
                FILTER (WHERE b.id IS NOT NULL),
                '[]'::json
              ) AS batches
       FROM users u
       LEFT JOIN branches br ON br.id = u.branch_id
       LEFT JOIN batch_members bm ON bm.user_id = u.id
       LEFT JOIN batches b ON b.id = bm.batch_id
       ${whereClause}
       GROUP BY u.id, br.name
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
    const { status, role, courseLevel } = req.body;
    if (!['pending', 'approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    if (role !== undefined && role !== null && !['student', 'teacher', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }
    if (courseLevel !== undefined && courseLevel !== null && courseLevel !== '' && !['A1', 'A2', 'B1'].includes(courseLevel)) {
      return res.status(400).json({ error: 'Invalid course level (must be A1, A2, or B1)' });
    }
    const updateCourse = courseLevel !== undefined || (role && role !== 'student');
    const normalizedCourseLevel =
      role && role !== 'student'
        ? null
        : courseLevel && ['A1', 'A2', 'B1'].includes(courseLevel)
          ? courseLevel
          : null;

    const { rows } = await pool.query(
      `UPDATE users
       SET status = $1,
           role = COALESCE($2, role),
           course_level = CASE WHEN $3::boolean THEN $4 ELSE course_level END,
           updated_at = NOW()
       WHERE id = $5
       RETURNING id, username, name, email, role, course_level, status`,
      [status, role ?? null, updateCourse, normalizedCourseLevel, id]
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
    const {
      name,
      username,
      email,
      mobile,
      qualification,
      address,
      subject,
      role,
      status,
      batchIds,
      courseLevel,
      roleChangeReason,
      batchChangeReason,
    } = req.body;

    const trimmedName = name !== undefined ? String(name).trim() : undefined;
    const trimmedUsername = username !== undefined ? String(username).trim().toLowerCase() : undefined;
    const trimmedEmail = email !== undefined ? String(email).trim().toLowerCase() : undefined;
    const trimmedMobile = mobile !== undefined && mobile !== null ? String(mobile).trim() : '';

    if (trimmedName !== undefined && trimmedName.length < 2) {
      return res.status(400).json({ error: 'Full name must be at least 2 characters' });
    }
    if (trimmedUsername !== undefined && (trimmedUsername.length < 2 || !/^[a-zA-Z0-9._-]+$/.test(trimmedUsername))) {
      return res.status(400).json({ error: 'Username must be at least 2 characters (letters, numbers, ., _, -)' });
    }
    if (trimmedEmail !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return res.status(400).json({ error: 'Valid email address is required' });
    }
    if (trimmedMobile && !/^\d{10}$/.test(trimmedMobile)) {
      return res.status(400).json({ error: 'Mobile number must be exactly 10 digits' });
    }
    if (role !== undefined && !['student', 'teacher', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }
    if (status !== undefined && !['approved', 'pending', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    if (courseLevel !== undefined && courseLevel !== null && courseLevel !== '' && !['A1', 'A2', 'B1'].includes(courseLevel)) {
      return res.status(400).json({ error: 'Invalid course level (must be A1, A2, or B1)' });
    }

    await client.query('BEGIN');

    const currentRes = await client.query('SELECT role FROM users WHERE id = $1', [id]);
    if (currentRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'User not found' });
    }
    const existingRole = currentRes.rows[0].role;
    const nextRole = role || existingRole;
    const isStudentTeacherSwitch =
      (existingRole === 'student' && nextRole === 'teacher') ||
      (existingRole === 'teacher' && nextRole === 'student');

    const trimmedReason = typeof roleChangeReason === 'string' ? roleChangeReason.trim() : '';
    if (isStudentTeacherSwitch && trimmedReason.length < 5) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: 'Please provide a reason (at least 5 characters) when changing between Student and Teacher.',
      });
    }

    const updateCourse = courseLevel !== undefined || nextRole !== 'student';
    const normalizedCourseLevel =
      nextRole !== 'student'
        ? null
        : courseLevel && ['A1', 'A2', 'B1'].includes(courseLevel)
          ? courseLevel
          : null;

    const { rows } = await client.query(
      `UPDATE users
       SET name = COALESCE($1, name),
           username = COALESCE($2, username),
           email = COALESCE($3, email),
           mobile = $4,
           qualification = $5,
           address = $6,
           subject = $7,
           role = COALESCE($8, role),
           status = COALESCE($9, status),
           course_level = CASE WHEN $10::boolean THEN $11 ELSE course_level END,
           role_change_reason = CASE WHEN $12::boolean THEN $13 ELSE role_change_reason END,
           role_changed_at = CASE WHEN $12::boolean THEN NOW() ELSE role_changed_at END,
           role_changed_by = CASE WHEN $12::boolean THEN $14 ELSE role_changed_by END,
           updated_at = NOW()
       WHERE id = $15
       RETURNING id, username, name, email, mobile, qualification, address, subject, role, course_level, status, role_change_reason, role_changed_at`,
      [
        trimmedName || null,
        trimmedUsername || null,
        trimmedEmail || null,
        trimmedMobile || null,
        qualification?.trim() || null,
        address?.trim() || null,
        subject?.trim() || null,
        role || null,
        status || null,
        updateCourse,
        normalizedCourseLevel,
        isStudentTeacherSwitch,
        isStudentTeacherSwitch ? trimmedReason : null,
        isStudentTeacherSwitch ? req.user?.id || null : null,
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

      const prevBatchesRes = await client.query(
        'SELECT batch_id FROM batch_members WHERE user_id = $1',
        [id]
      );
      const prevBatchIds = prevBatchesRes.rows.map((r) => Number(r.batch_id));
      const addedBatchIds = uniqueBatchIds.filter((bId) => !prevBatchIds.includes(bId));
      const removedBatchIds = prevBatchIds.filter((bId) => !uniqueBatchIds.includes(bId));
      const hasBatchChanged = addedBatchIds.length > 0 || removedBatchIds.length > 0;

      const trimmedBatchReason = typeof batchChangeReason === 'string' ? batchChangeReason.trim() : '';
      if (hasBatchChanged && trimmedBatchReason.length < 5) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          error: 'Please provide a reason (at least 5 characters) when changing assigned batches.',
        });
      }

      await client.query('DELETE FROM batch_members WHERE user_id = $1', [id]);
      for (const bId of uniqueBatchIds) {
        await client.query(
          `INSERT INTO batch_members (batch_id, user_id, member_role)
           VALUES ($1, $2, $3)
           ON CONFLICT (batch_id, user_id) DO UPDATE SET member_role = EXCLUDED.member_role`,
          [bId, id, memberRole]
        );
      }

      if (hasBatchChanged) {
        const allInvolvedIds = [...new Set([...addedBatchIds, ...removedBatchIds, ...uniqueBatchIds])];
        const batchNamesRes = allInvolvedIds.length
          ? await client.query('SELECT id, name FROM batches WHERE id = ANY($1::int[])', [allInvolvedIds])
          : { rows: [] };
        const nameById = new Map(batchNamesRes.rows.map((b) => [Number(b.id), b.name]));
        const parts = [];
        if (addedBatchIds.length > 0) {
          parts.push(`Added: ${addedBatchIds.map((bId) => nameById.get(bId) || `#${bId}`).join(', ')}`);
        }
        if (removedBatchIds.length > 0) {
          parts.push(`Removed: ${removedBatchIds.map((bId) => nameById.get(bId) || `#${bId}`).join(', ')}`);
        }
        const changeSummary = parts.join(' | ');

        if (rows[0].role === 'student' || rows[0].role === 'teacher') {
          await client.query(
            `INSERT INTO notifications (title, message, target_role, target_user_id, created_by)
             VALUES ($1, $2, $3, $4, $5)`,
            [
              'Batch Assignment Updated',
              `Your batch assignment was updated (${changeSummary}). Reason: ${trimmedBatchReason}`,
              rows[0].role,
              rows[0].id,
              req.user?.id || null,
            ]
          );
        }

        if (rows[0].role === 'student') {
          const affectedIds = [...new Set([...addedBatchIds, ...removedBatchIds])];
          if (affectedIds.length > 0) {
            const teachersRes = await client.query(
              `SELECT DISTINCT user_id
               FROM batch_members
               WHERE batch_id = ANY($1::int[])
                 AND member_role = 'teacher'
                 AND user_id <> $2`,
              [affectedIds, rows[0].id]
            );
            for (const t of teachersRes.rows) {
              await client.query(
                `INSERT INTO notifications (title, message, target_role, target_user_id, created_by)
                 VALUES ($1, $2, 'teacher', $3, $4)`,
                [
                  'Student Batch Updated',
                  `${rows[0].name}'s batch assignment changed (${changeSummary}). Reason: ${trimmedBatchReason}`,
                  t.user_id,
                  req.user?.id || null,
                ]
              );
            }
          }
        }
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
