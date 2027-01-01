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
            u.username,
            u.name,
            u.email,
            u.mobile,
            u.qualification,
            u.address,
            u.course_level,
            u.course_levels,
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

async function assertTeacherOwnsStudent(client, teacherId, studentId) {
  const res = await client.query(
    `SELECT u.id, u.role, u.status
     FROM users u
     INNER JOIN batch_members sbm
       ON sbm.user_id = u.id
      AND sbm.member_role = 'student'
     INNER JOIN batch_members tbm
       ON tbm.batch_id = sbm.batch_id
      AND tbm.user_id = $1
     WHERE u.id = $2
       AND u.role = 'student'
     LIMIT 1`,
    [teacherId, studentId]
  );
  if (res.rows.length === 0) {
    const err = new Error('Student not found in your assigned batches');
    err.status = 404;
    throw err;
  }
  return res.rows[0];
}

export async function updateStudentForTeacher(
  teacherId,
  studentId,
  { name, username, email, mobile, qualification, address, courseLevel, courseLevels, status, batchIds }
) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await assertTeacherOwnsStudent(client, teacherId, studentId);

    const trimmedName = String(name || '').trim();
    const trimmedUsername = String(username || '').trim().toLowerCase();
    const trimmedEmail = String(email || '').trim().toLowerCase();
    const trimmedMobile = mobile ? String(mobile).trim() : '';

    const dup = await client.query(
      'SELECT id FROM users WHERE (email = $1 OR username = $2) AND id <> $3',
      [trimmedEmail, trimmedUsername, studentId]
    );
    if (dup.rows.length > 0) {
      await client.query('ROLLBACK');
      const err = new Error('Email or username is already in use by another user');
      err.status = 409;
      throw err;
    }

    const normalizedCourseLevels = Array.isArray(courseLevels)
      ? ['A1', 'A2', 'B1'].filter((lvl) => courseLevels.includes(lvl))
      : courseLevel && ['A1', 'A2', 'B1'].includes(courseLevel)
        ? [courseLevel]
        : [];
    const normalizedCourseLevel = normalizedCourseLevels[0] || null;

    const { rows } = await client.query(
      `UPDATE users
       SET name = $1,
           username = $2,
           email = $3,
           mobile = $4,
           qualification = $5,
           address = $6,
           course_level = $7,
           course_levels = $8::text[],
           status = COALESCE($9, status),
           updated_at = NOW()
       WHERE id = $10 AND role = 'student'
       RETURNING id, username, name, email, mobile, qualification, address, course_level, course_levels, status`,
      [
        trimmedName,
        trimmedUsername,
        trimmedEmail,
        trimmedMobile || null,
        qualification ? String(qualification).trim() : null,
        address ? String(address).trim() : null,
        normalizedCourseLevel,
        normalizedCourseLevels,
        status || null,
        studentId,
      ]
    );

    if (Array.isArray(batchIds)) {
      const teacherBatchesRes = await client.query(
        'SELECT batch_id FROM batch_members WHERE user_id = $1',
        [teacherId]
      );
      const allowedSet = new Set(teacherBatchesRes.rows.map((r) => Number(r.batch_id)));
      const nextIds = [...new Set(batchIds.map(Number).filter((id) => allowedSet.has(id)))];
      if (nextIds.length === 0) {
        await client.query('ROLLBACK');
        const err = new Error('Student must remain in at least one of your assigned batches');
        err.status = 400;
        throw err;
      }

      const allowedArr = [...allowedSet];
      await client.query(
        `DELETE FROM batch_members
         WHERE user_id = $1
           AND member_role = 'student'
           AND batch_id = ANY($2::int[])
           AND NOT (batch_id = ANY($3::int[]))`,
        [studentId, allowedArr, nextIds]
      );

      for (const bid of nextIds) {
        await client.query(
          `INSERT INTO batch_members (batch_id, user_id, member_role)
           VALUES ($1, $2, 'student')
           ON CONFLICT (batch_id, user_id) DO NOTHING`,
          [bid, studentId]
        );
      }
    }

    const batchesRes = await client.query(
      `SELECT b.id, b.name, b.level
       FROM batches b
       INNER JOIN batch_members bm ON bm.batch_id = b.id AND bm.user_id = $1
       INNER JOIN batch_members tbm ON tbm.batch_id = b.id AND tbm.user_id = $2
       ORDER BY b.name ASC`,
      [studentId, teacherId]
    );

    await client.query('COMMIT');
    return { ...rows[0], batches: batchesRes.rows };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export async function updateStudentStatusForTeacher(teacherId, studentId, status) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await assertTeacherOwnsStudent(client, teacherId, studentId);
    const { rows } = await client.query(
      `UPDATE users
       SET status = $1, updated_at = NOW()
       WHERE id = $2 AND role = 'student'
       RETURNING id, username, name, email, status`,
      [status, studentId]
    );
    await client.query('COMMIT');
    return rows[0];
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}
