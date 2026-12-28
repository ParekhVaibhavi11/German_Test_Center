import bcrypt from 'bcryptjs';
import { pool } from '../../../core/config/db.js';
import { toSqlLikePattern } from '../../../core/utils/searchNormalize.js';

export async function findBatchesByTeacherId(teacherId) {
  const { rows } = await pool.query(
    `SELECT b.id,
            b.name,
            b.level,
            b.description,
            b.timing,
            b.is_active,
            b.created_at,
            COUNT(DISTINCT sbm.user_id)::int AS student_count
     FROM batches b
     INNER JOIN batch_members tbm
       ON tbm.batch_id = b.id
      AND tbm.user_id = $1
     LEFT JOIN batch_members sbm
       ON sbm.batch_id = b.id
      AND sbm.member_role = 'student'
     GROUP BY b.id
     ORDER BY b.created_at DESC`,
    [teacherId]
  );
  return rows;
}

export async function findStudentsByTeacherId(
  teacherId,
  { batchId = null, search = '', page = 1, limit = 25, isPaged = false } = {}
) {
  const params = [teacherId];
  const conditions = [`u.role = 'student'`];

  if (batchId) {
    params.push(batchId);
    conditions.push(`b.id = $${params.length}`);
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

  const whereClause = `WHERE ${conditions.join(' AND ')}`;
  let total = 0;
  let safePage = 1;
  let pagingSql = '';
  let queryParams = params;

  if (isPaged) {
    const countRes = await pool.query(
      `SELECT COUNT(DISTINCT u.id)::int AS total
       FROM users u
       INNER JOIN batch_members sbm
         ON sbm.user_id = u.id
        AND sbm.member_role = 'student'
       INNER JOIN batches b
         ON b.id = sbm.batch_id
       INNER JOIN batch_members tbm
         ON tbm.batch_id = b.id
        AND tbm.user_id = $1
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
    `SELECT u.id,
            u.name,
            u.email,
            u.status,
            (
              SELECT MAX(GREATEST(a.submitted_at, a.started_at))
              FROM attempts a
              WHERE a.user_id = u.id
            ) AS last_activity_at,
            COALESCE(
              json_agg(
                DISTINCT jsonb_build_object(
                  'id', b.id,
                  'name', b.name,
                  'level', b.level
                )
              ) FILTER (WHERE b.id IS NOT NULL),
              '[]'::json
            ) AS batches
     FROM users u
     INNER JOIN batch_members sbm
       ON sbm.user_id = u.id
      AND sbm.member_role = 'student'
     INNER JOIN batches b
       ON b.id = sbm.batch_id
     INNER JOIN batch_members tbm
       ON tbm.batch_id = b.id
      AND tbm.user_id = $1
     ${whereClause}
     GROUP BY u.id
     ORDER BY u.name ASC, u.id ASC
     ${pagingSql}`,
    queryParams
  );

  const idsRes = await pool.query(
    `SELECT DISTINCT u.id
     FROM users u
     INNER JOIN batch_members sbm
       ON sbm.user_id = u.id
      AND sbm.member_role = 'student'
     INNER JOIN batches b
       ON b.id = sbm.batch_id
     INNER JOIN batch_members tbm
       ON tbm.batch_id = b.id
      AND tbm.user_id = $1
     ${whereClause}`,
    params
  );

  return {
    rows,
    total,
    page: safePage,
    limit,
    matchingIds: idsRes.rows.map((r) => r.id),
  };
}

export async function createStudentForTeacher(
  teacherId,
  { name, email, username, mobile, qualification, password, courseLevel, batchId }
) {
  const client = await pool.connect();
  try {
    const trimmedName = String(name || '').trim();
    const trimmedEmail = String(email || '').trim().toLowerCase();
    const trimmedMobile = mobile ? String(mobile).trim() : '';
    const trimmedUsername = username
      ? String(username).trim().toLowerCase()
      : trimmedEmail.split('@')[0].replace(/[^a-zA-Z0-9._-]/g, '');

    if (trimmedUsername.length < 2 || !/^[a-zA-Z0-9._-]+$/.test(trimmedUsername)) {
      const err = new Error('Username must be at least 2 characters (letters, numbers, ., _, -)');
      err.status = 400;
      throw err;
    }

    await client.query('BEGIN');

    const batchRes = await client.query(
      `SELECT b.id, b.name, b.level, b.branch_id
       FROM batches b
       INNER JOIN batch_members tbm
         ON tbm.batch_id = b.id
        AND tbm.user_id = $1
       WHERE b.id = $2
       LIMIT 1`,
      [teacherId, batchId]
    );
    const assignedBatch = batchRes.rows[0];
    if (!assignedBatch) {
      await client.query('ROLLBACK');
      const err = new Error('You can only add students to your assigned batches');
      err.status = 403;
      throw err;
    }

    const existing = await client.query(
      'SELECT id FROM users WHERE email = $1 OR username = $2',
      [trimmedEmail, trimmedUsername]
    );
    if (existing.rows.length > 0) {
      await client.query('ROLLBACK');
      const err = new Error('Email or username already exists');
      err.status = 409;
      throw err;
    }

    let resolvedBranchId = assignedBatch.branch_id || null;
    if (!resolvedBranchId) {
      const defBr = await client.query(
        'SELECT id FROM branches WHERE is_active = TRUE ORDER BY id ASC LIMIT 1'
      );
      resolvedBranchId = defBr.rows[0]?.id || null;
    }

    const normalizedCourseLevel =
      courseLevel && ['A1', 'A2', 'B1'].includes(courseLevel) ? courseLevel : null;
    const passwordHash = await bcrypt.hash(password, 10);

    const { rows } = await client.query(
      `INSERT INTO users (username, name, email, mobile, qualification, password_hash, role, course_level, branch_id, status, is_verified)
       VALUES ($1, $2, $3, $4, $5, $6, 'student', $7, $8, 'approved', TRUE)
       RETURNING id, username, name, email, mobile, qualification, role, course_level, branch_id, status, is_verified, created_at`,
      [
        trimmedUsername,
        trimmedName,
        trimmedEmail,
        trimmedMobile || null,
        qualification ? String(qualification).trim() : null,
        passwordHash,
        normalizedCourseLevel,
        resolvedBranchId,
      ]
    );

    const student = rows[0];
    await client.query(
      `INSERT INTO batch_members (batch_id, user_id, member_role)
       VALUES ($1, $2, 'student')
       ON CONFLICT (batch_id, user_id) DO NOTHING`,
      [assignedBatch.id, student.id]
    );

    await client.query('COMMIT');
    return {
      ...student,
      batches: [{ id: assignedBatch.id, name: assignedBatch.name, level: assignedBatch.level }],
    };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}
