import bcrypt from 'bcryptjs';
import * as XLSX from 'xlsx';
import { pool } from '../../../core/config/db.js';
import { buildPaginatedResponse, parseListParams } from '../../../core/utils/pagination.js';
import { toSqlLikePattern } from '../../../core/utils/searchNormalize.js';
import { presence } from '../../notifications/services/presence.js';

export async function listUsers(req, res) {
  try {
    const {
      role,
      status,
      batchId,
      tab,
      courseLevel,
      sortBy = 'created_at',
      sortDir = 'desc',
    } = req.query;
    const { search, page, limit, isPaged } = parseListParams(req.query);
    const conditions = [];
    const params = [];

    if (tab === 'pending') {
      conditions.push(`u.status = 'pending'`);
    } else if (['student', 'teacher', 'admin'].includes(tab)) {
      params.push(tab);
      conditions.push(`u.role = $${params.length}`);
    }

    if (role) {
      params.push(role);
      conditions.push(`u.role = $${params.length}`);
      if (!status && !tab) {
        conditions.push(`u.status <> 'pending'`);
      }
    }
    if (status && status !== 'all') {
      params.push(status);
      conditions.push(`u.status = $${params.length}`);
    }
    if (courseLevel && courseLevel !== 'all') {
      params.push(courseLevel);
      conditions.push(`u.course_level = $${params.length}`);
    }
    if (batchId) {
      params.push(Number(batchId));
      conditions.push(
        `EXISTS (SELECT 1 FROM batch_members bm2 WHERE bm2.user_id = u.id AND bm2.batch_id = $${params.length})`
      );
    }
    if (search) {
      const pattern = toSqlLikePattern(search);
      if (pattern) {
        params.push(pattern);
        conditions.push(
          `(normalize_german_search(u.name) LIKE $${params.length} ESCAPE '\\' OR normalize_german_search(u.email) LIKE $${params.length} ESCAPE '\\' OR normalize_german_search(COALESCE(u.username, '')) LIKE $${params.length} ESCAPE '\\')`
        );
      }
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const dir = String(sortDir).toLowerCase() === 'asc' ? 'ASC' : 'DESC';

    const orderExpr =
      sortBy === 'role'
        ? `CASE WHEN u.status = 'pending' THEN 'pending role' ELSE COALESCE(u.role, '') END ${dir}, u.id DESC`
        : sortBy === 'status'
          ? `COALESCE(u.status, '') ${dir}, u.id DESC`
          : sortBy === 'batches'
            ? `COALESCE(STRING_AGG(b.name, ', ' ORDER BY b.name), '') ${dir}, u.id DESC`
            : `CASE WHEN u.status = 'pending' THEN 0 ELSE 1 END ASC, u.created_at ${dir}, u.id DESC`;

    let total = 0;
    let safePage = 1;
    let pagingSql = '';
    let queryParams = params;

    if (isPaged) {
      const countRes = await pool.query(
        `SELECT COUNT(*)::int AS total FROM users u ${whereClause}`,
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
      `SELECT u.id, u.username, u.name, u.email, u.mobile, u.qualification,
              u.address, u.subject, u.role, u.course_level, u.status, u.is_verified,
              u.branch_id, br.name AS branch_name,
              COALESCE(
                (SELECT array_agg(tb.branch_id) FROM teacher_branches tb WHERE tb.user_id = u.id),
                ARRAY[]::integer[]
              ) AS authorized_branch_ids,
              u.role_change_reason, u.role_changed_at, u.created_at, u.updated_at,
              (
                SELECT MAX(GREATEST(a.submitted_at, a.started_at))
                FROM attempts a
                WHERE a.user_id = u.id
              ) AS last_activity_at,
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
       ORDER BY ${orderExpr}
       ${pagingSql}`,
      queryParams
    );

    const now = Date.now();
    const users = rows.map((u) => ({ ...u, is_online: presence.isOnline(u.id, now) }));
    const onlineIds = presence.onlineIds(now);
    let onlineCount = users.filter((u) => u.is_online).length;

    if (isPaged) {
      if (onlineIds.length > 0) {
        const onlineRes = await pool.query(
          `SELECT COUNT(*)::int AS cnt FROM users u ${whereClause ? `${whereClause} AND` : 'WHERE'} u.id = ANY($${params.length + 1}::int[])`,
          [...params, onlineIds]
        );
        onlineCount = onlineRes.rows[0]?.cnt || 0;
      } else {
        onlineCount = 0;
      }
      const countsRes = await pool.query(
        `SELECT
           COUNT(*)::int AS total,
           COUNT(*) FILTER (WHERE status = 'pending')::int AS pending,
           COUNT(*) FILTER (WHERE status = 'approved')::int AS approved,
           COUNT(*) FILTER (WHERE status = 'rejected')::int AS rejected,
           COUNT(*) FILTER (WHERE role = 'student')::int AS students,
           COUNT(*) FILTER (WHERE role = 'teacher')::int AS teachers,
           COUNT(*) FILTER (WHERE role = 'admin')::int AS admins
         FROM users`
      );
      const counts = countsRes.rows[0] || {
        total: users.length,
        pending: 0,
        approved: 0,
        rejected: 0,
        students: 0,
        teachers: 0,
        admins: 0,
      };
      return res.json(
        buildPaginatedResponse('users', users, {
          page: safePage,
          limit,
          total,
          extra: { counts, onlineCount },
        })
      );
    }

    return res.json({ users, onlineCount });
  } catch (err) {
    console.error('List users error:', err);
    return res.status(500).json({ error: 'Failed to load users' });
  }
}

export async function createUser(req, res) {
  const client = await pool.connect();
  try {
    const {
      username,
      name,
      email,
      mobile,
      qualification,
      password,
      role = 'student',
      status = 'approved',
      courseLevel,
      branchId,
    } = req.body;

    const trimmedName = String(name || '').trim();
    const trimmedEmail = String(email || '').trim().toLowerCase();
    const trimmedMobile = mobile ? String(mobile).trim() : '';
    const trimmedUsername = username
      ? String(username).trim().toLowerCase()
      : trimmedEmail.split('@')[0].replace(/[^a-zA-Z0-9._-]/g, '');

    if (trimmedName.length < 2) {
      return res.status(400).json({ error: 'Full name must be at least 2 characters' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return res.status(400).json({ error: 'Valid email address is required' });
    }
    if (trimmedUsername.length < 2 || !/^[a-zA-Z0-9._-]+$/.test(trimmedUsername)) {
      return res.status(400).json({ error: 'Username must be at least 2 characters (letters, numbers, ., _, -)' });
    }
    if (trimmedMobile && !/^\d{10}$/.test(trimmedMobile)) {
      return res.status(400).json({ error: 'Mobile number must be exactly 10 digits' });
    }
    if (!password || String(password).length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }
    if (!['student', 'teacher', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }
    if (courseLevel && !['A1', 'A2', 'B1'].includes(courseLevel)) {
      return res.status(400).json({ error: 'Invalid course level (must be A1, A2, or B1)' });
    }

    const normalizedCourseLevel =
      role === 'student' && courseLevel && ['A1', 'A2', 'B1'].includes(courseLevel) ? courseLevel : null;

    await client.query('BEGIN');

    const existing = await client.query(
      'SELECT id FROM users WHERE email = $1 OR username = $2',
      [trimmedEmail, trimmedUsername]
    );
    if (existing.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Email or username already exists' });
    }

    let resolvedBranchId = branchId ? Number(branchId) : null;
    if (!resolvedBranchId) {
      const defBr = await client.query('SELECT id FROM branches WHERE is_active = TRUE ORDER BY id ASC LIMIT 1');
      resolvedBranchId = defBr.rows[0]?.id || null;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const { rows } = await client.query(
      `INSERT INTO users (username, name, email, mobile, qualification, password_hash, role, course_level, branch_id, status, is_verified)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, TRUE)
       RETURNING id, username, name, email, mobile, qualification, role, course_level, branch_id, status, is_verified, created_at`,
      [
        trimmedUsername,
        trimmedName,
        trimmedEmail,
        trimmedMobile || null,
        qualification?.trim() || null,
        passwordHash,
        role,
        normalizedCourseLevel,
        resolvedBranchId,
        status,
      ]
    );

    if (role === 'teacher' && resolvedBranchId) {
      await client.query(
        `INSERT INTO teacher_branches (user_id, branch_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [rows[0].id, resolvedBranchId]
      );
    }

    await client.query('COMMIT');
    return res.status(201).json({ user: rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Create user error:', err);
    return res.status(500).json({ error: 'Failed to create user' });
  } finally {
    client.release();
  }
}

export async function parseUsersFile(req, res) {
  try {
    if (!req.file?.buffer) {
      return res.status(400).json({ error: 'Please upload a CSV or Excel file' });
    }
    const wb = XLSX.read(req.file.buffer, { type: 'buffer' });
    const firstSheet = wb.SheetNames[0];
    if (!firstSheet) {
      return res.status(400).json({ error: 'The uploaded file has no sheets' });
    }
    const rawJson = XLSX.utils.sheet_to_json(wb.Sheets[firstSheet], { defval: '' });
    const users = rawJson
      .map((raw, idx) => {
        const map = {};
        for (const [k, v] of Object.entries(raw || {})) {
          map[String(k).trim().toLowerCase().replace(/[\s-]+/g, '_')] = v;
        }
        return {
          row: idx + 2,
          name: String(map.name || map.full_name || '').trim(),
          username: String(map.username || '').trim(),
          email: String(map.email || '').trim().toLowerCase(),
          mobile: String(map.mobile || map.phone || map.mobile_number || '').replace(/\D/g, ''),
          role: String(map.role || 'student').trim().toLowerCase(),
          courseLevel: String(map.course_level || map.course || map.level || '').trim().toUpperCase(),
          branch: String(map.branch || '').trim(),
          qualification: String(map.qualification || '').trim(),
          password: String(map.password || '').trim(),
        };
      })
      .filter((r) => r.name || r.email);

    if (users.length === 0) {
      return res.status(400).json({ error: 'No user rows found in the uploaded file' });
    }
    return res.json({ users });
  } catch (err) {
    console.error('Parse users file error:', err);
    return res.status(400).json({ error: 'Could not parse CSV/Excel file' });
  }
}

export async function bulkCreateUsers(req, res) {
  const { users: rowsInput, defaultPassword = '', defaultBranchId = null, defaultCourseLevel = '' } = req.body || {};
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) {
    return res.status(400).json({ error: 'At least one user row is required' });
  }
  if (rowsInput.length > 500) {
    return res.status(400).json({ error: 'Maximum 500 users per bulk upload' });
  }

  const branchesRes = await pool.query('SELECT id, name, code FROM branches WHERE is_active = TRUE ORDER BY id ASC');
  const branches = branchesRes.rows;
  const fallbackBranchId = defaultBranchId ? Number(defaultBranchId) : branches[0]?.id || null;

  const created = [];
  const failed = [];

  for (let idx = 0; idx < rowsInput.length; idx += 1) {
    const raw = rowsInput[idx] || {};
    const rowNum = raw.row || idx + 1;
    const trimmedName = String(raw.name || '').trim();
    const trimmedEmail = String(raw.email || '').trim().toLowerCase();
    const role = String(raw.role || 'student').trim().toLowerCase();
    const trimmedMobile = raw.mobile ? String(raw.mobile).replace(/\D/g, '') : '';
    const rawCourse = String(raw.courseLevel || raw.course_level || defaultCourseLevel || '').trim().toUpperCase();
    const rawPassword = String(raw.password || defaultPassword || '').trim();
    const trimmedUsername = raw.username
      ? String(raw.username).trim().toLowerCase()
      : trimmedEmail.split('@')[0]?.replace(/[^a-zA-Z0-9._-]/g, '') || '';

    const fail = (reason) => {
      failed.push({ row: rowNum, name: trimmedName || '—', email: trimmedEmail || '—', role, reason });
    };

    if (trimmedName.length < 2) { fail('Full name is required (min 2 chars)'); continue; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) { fail('Invalid email address'); continue; }
    if (!['student', 'teacher', 'admin'].includes(role)) { fail(`Invalid role "${role}" (must be student, teacher, or admin)`); continue; }
    if (trimmedUsername.length < 2 || !/^[a-zA-Z0-9._-]+$/.test(trimmedUsername)) { fail('Invalid username'); continue; }
    if (trimmedMobile && !/^\d{10}$/.test(trimmedMobile)) { fail('Mobile must be 10 digits'); continue; }
    if (rawCourse && !['A1', 'A2', 'B1'].includes(rawCourse)) { fail(`Invalid course level "${rawCourse}" (must be A1, A2, or B1)`); continue; }
    if (rawPassword.length < 8) { fail('Password must be at least 8 characters (provide in file or set Default Password)'); continue; }

    let resolvedBranchId = fallbackBranchId;
    if (raw.branch) {
      const bKey = String(raw.branch).trim().toLowerCase();
      const matched = branches.find((b) => b.name.toLowerCase() === bKey || b.code.toLowerCase() === bKey);
      if (!matched) { fail(`Unknown branch "${raw.branch}"`); continue; }
      resolvedBranchId = matched.id;
    }

    const normalizedCourseLevel = role === 'student' && rawCourse ? rawCourse : null;

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const dup = await client.query('SELECT id FROM users WHERE email = $1 OR username = $2', [trimmedEmail, trimmedUsername]);
      if (dup.rows.length > 0) {
        await client.query('ROLLBACK');
        fail('Email or username already exists');
        continue;
      }

      const passwordHash = await bcrypt.hash(rawPassword, 10);
      const { rows } = await client.query(
        `INSERT INTO users (username, name, email, mobile, qualification, password_hash, role, course_level, branch_id, status, is_verified)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'approved', TRUE)
         RETURNING id, username, name, email, role, course_level`,
        [
          trimmedUsername,
          trimmedName,
          trimmedEmail,
          trimmedMobile || null,
          raw.qualification ? String(raw.qualification).trim() : null,
          passwordHash,
          role,
          normalizedCourseLevel,
          resolvedBranchId,
        ]
      );

      if (role === 'teacher' && resolvedBranchId) {
        await client.query(
          `INSERT INTO teacher_branches (user_id, branch_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [rows[0].id, resolvedBranchId]
        );
      }

      await client.query('COMMIT');
      created.push(rows[0]);
    } catch (err) {
      await client.query('ROLLBACK');
      fail(err.message || 'Database error');
    } finally {
      client.release();
    }
  }

  return res.status(201).json({
    created,
    failed,
    summary: {
      total: rowsInput.length,
      createdCount: created.length,
      failedCount: failed.length,
    },
  });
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

export async function bulkUserAction(req, res) {
  const { userIds, action, role, courseLevel, batchIds, mode = 'add', reason } = req.body || {};

  if (!Array.isArray(userIds) || userIds.length === 0) {
    return res.status(400).json({ error: 'Select at least one user' });
  }
  const uniqueUserIds = [...new Set(userIds.map(Number).filter((n) => Number.isInteger(n) && n > 0))];
  if (uniqueUserIds.length === 0) {
    return res.status(400).json({ error: 'No valid user IDs provided' });
  }
  if (!['approve', 'reject', 'assign_batches', 'set_course'].includes(action)) {
    return res.status(400).json({ error: 'Invalid bulk action' });
  }

  if (action === 'approve') {
    if (!['student', 'teacher'].includes(role)) {
      return res.status(400).json({ error: 'Role must be student or teacher when approving' });
    }
    if (role === 'student' && !['A1', 'A2', 'B1'].includes(courseLevel || 'A1')) {
      return res.status(400).json({ error: 'Course level must be A1, A2, or B1' });
    }
  }
  if (action === 'set_course' && !['A1', 'A2', 'B1'].includes(courseLevel)) {
    return res.status(400).json({ error: 'Course level must be A1, A2, or B1' });
  }
  if (action === 'assign_batches') {
    if (!Array.isArray(batchIds) || batchIds.length === 0) {
      return res.status(400).json({ error: 'Select at least one batch' });
    }
    if (typeof reason !== 'string' || reason.trim().length < 5) {
      return res.status(400).json({ error: 'Please provide a reason (at least 5 characters) for batch changes' });
    }
  }

  const client = await pool.connect();
  const succeeded = [];
  const failed = [];

  try {
    const cleanBatchIds = Array.isArray(batchIds)
      ? [...new Set(batchIds.map(Number).filter((n) => Number.isInteger(n) && n > 0))]
      : [];
    const trimmedReason = typeof reason === 'string' ? reason.trim() : '';

    for (const targetId of uniqueUserIds) {
      try {
        await client.query('BEGIN');
        const userRes = await client.query(
          'SELECT id, name, role, status, course_level FROM users WHERE id = $1',
          [targetId]
        );
        if (userRes.rows.length === 0) {
          await client.query('ROLLBACK');
          failed.push({ id: targetId, error: 'User not found' });
          continue;
        }
        const target = userRes.rows[0];

        if (action === 'reject') {
          if (targetId === req.user.id) {
            await client.query('ROLLBACK');
            failed.push({ id: targetId, name: target.name, error: 'Cannot deactivate your own account' });
            continue;
          }
          const { rows } = await client.query(
            `UPDATE users SET status = 'rejected', updated_at = NOW() WHERE id = $1 RETURNING id, name, role, status`,
            [targetId]
          );
          await client.query('COMMIT');
          succeeded.push(rows[0]);
          continue;
        }

        if (action === 'approve') {
          const nextCourse = role === 'student' ? (courseLevel || 'A1') : null;
          const { rows } = await client.query(
            `UPDATE users
             SET status = 'approved', role = $1, course_level = $2, updated_at = NOW()
             WHERE id = $3
             RETURNING id, name, role, course_level, status`,
            [role, nextCourse, targetId]
          );
          await client.query('COMMIT');
          succeeded.push(rows[0]);
          continue;
        }

        if (action === 'set_course') {
          if (target.role !== 'student') {
            await client.query('ROLLBACK');
            failed.push({ id: targetId, name: target.name, error: 'Course level applies only to students' });
            continue;
          }
          const { rows } = await client.query(
            `UPDATE users SET course_level = $1, updated_at = NOW() WHERE id = $2 RETURNING id, name, role, course_level, status`,
            [courseLevel, targetId]
          );
          await client.query('COMMIT');
          succeeded.push(rows[0]);
          continue;
        }

        if (action === 'assign_batches') {
          if (!['student', 'teacher'].includes(target.role)) {
            await client.query('ROLLBACK');
            failed.push({ id: targetId, name: target.name, error: 'Only students and teachers can be assigned to batches' });
            continue;
          }
          const memberRole = target.role === 'teacher' ? 'teacher' : 'student';
          const prevRes = await client.query('SELECT batch_id FROM batch_members WHERE user_id = $1', [targetId]);
          const prevBatchIds = prevRes.rows.map((r) => Number(r.batch_id));
          const nextBatchIds =
            mode === 'replace'
              ? cleanBatchIds
              : [...new Set([...prevBatchIds, ...cleanBatchIds])];

          const addedBatchIds = nextBatchIds.filter((bId) => !prevBatchIds.includes(bId));
          const removedBatchIds = prevBatchIds.filter((bId) => !nextBatchIds.includes(bId));

          if (mode === 'replace') {
            await client.query('DELETE FROM batch_members WHERE user_id = $1', [targetId]);
          }
          for (const bId of nextBatchIds) {
            await client.query(
              `INSERT INTO batch_members (batch_id, user_id, member_role)
               VALUES ($1, $2, $3)
               ON CONFLICT (batch_id, user_id) DO UPDATE SET member_role = EXCLUDED.member_role`,
              [bId, targetId, memberRole]
            );
          }

          if (addedBatchIds.length > 0 || removedBatchIds.length > 0) {
            const involvedIds = [...new Set([...addedBatchIds, ...removedBatchIds, ...nextBatchIds])];
            const bNamesRes = involvedIds.length
              ? await client.query('SELECT id, name FROM batches WHERE id = ANY($1::int[])', [involvedIds])
              : { rows: [] };
            const nameById = new Map(bNamesRes.rows.map((b) => [Number(b.id), b.name]));
            const parts = [];
            if (addedBatchIds.length > 0) {
              parts.push(`Added: ${addedBatchIds.map((bId) => nameById.get(bId) || `#${bId}`).join(', ')}`);
            }
            if (removedBatchIds.length > 0) {
              parts.push(`Removed: ${removedBatchIds.map((bId) => nameById.get(bId) || `#${bId}`).join(', ')}`);
            }
            const changeSummary = parts.join(' | ');

            await client.query(
              `INSERT INTO notifications (title, message, target_role, target_user_id, created_by)
               VALUES ($1, $2, $3, $4, $5)`,
              [
                'Batch Assignment Updated',
                `Your batch assignment was updated (${changeSummary}). Reason: ${trimmedReason}`,
                target.role,
                targetId,
                req.user?.id || null,
              ]
            );
          }

          await client.query('COMMIT');
          succeeded.push({ id: targetId, name: target.name });
        }
      } catch (rowErr) {
        await client.query('ROLLBACK').catch(() => {});
        failed.push({ id: targetId, error: rowErr.message || 'Action failed' });
      }
    }

    return res.json({
      succeeded,
      failed,
      summary: { succeeded: succeeded.length, failed: failed.length },
    });
  } catch (err) {
    console.error('Bulk user action error:', err);
    return res.status(500).json({ error: 'Failed to execute bulk user action' });
  } finally {
    client.release();
  }
}
