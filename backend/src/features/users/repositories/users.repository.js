import { pool, withTransaction } from '../../../core/config/db.js';
import { toSqlLikePattern } from '../../../core/utils/searchNormalize.js';

export async function findUsers({
  role,
  status,
  batchId,
  tab,
  courseLevel,
  sortBy = 'created_at',
  sortDir = 'desc',
  search,
  page,
  limit,
  isPaged,
  onlineIds = [],
}) {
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
    conditions.push(`($${params.length} = ANY(u.course_levels) OR u.course_level = $${params.length})`);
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
            u.address, u.subject, u.role, u.course_level, u.course_levels, u.status, u.is_verified,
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
              json_agg(
                json_build_object(
                  'id', b.id,
                  'name', b.name,
                  'level', b.level,
                  'enabled_levels', COALESCE(
                    (SELECT array_agg(bc.level ORDER BY bc.level ASC) FROM batch_courses bc WHERE bc.batch_id = b.id),
                    CASE WHEN b.level IS NOT NULL THEN ARRAY[b.level] ELSE ARRAY[]::text[] END
                  )
                )
              )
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

  let onlineCount = null;
  let counts = null;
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
    counts = countsRes.rows[0] || null;
  }

  return { rows, total, safePage, onlineCount, counts };
}

export async function findActiveBranches() {
  const { rows } = await pool.query(
    'SELECT id, name, code FROM branches WHERE is_active = TRUE ORDER BY id ASC'
  );
  return rows;
}

export async function createUserWithBranch({
  username,
  name,
  email,
  mobile,
  qualification,
  passwordHash,
  role,
  courseLevel,
  courseLevels = [],
  branchId,
  status,
  returningCols = 'id, username, name, email, mobile, qualification, role, course_level, course_levels, branch_id, status, is_verified, created_at',
}) {
  return withTransaction(async (client) => {
    const existing = await client.query(
      'SELECT id FROM users WHERE email = $1 OR username = $2',
      [email, username]
    );
    if (existing.rows.length > 0) {
      return { conflict: true, user: null };
    }

    let resolvedBranchId = branchId || null;
    if (!resolvedBranchId) {
      const defBr = await client.query(
        'SELECT id FROM branches WHERE is_active = TRUE ORDER BY id ASC LIMIT 1'
      );
      resolvedBranchId = defBr.rows[0]?.id || null;
    }

    const { rows } = await client.query(
      `INSERT INTO users (username, name, email, mobile, qualification, password_hash, role, course_level, course_levels, branch_id, status, is_verified)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, TRUE)
       RETURNING ${returningCols}`,
      [
        username,
        name,
        email,
        mobile || null,
        qualification || null,
        passwordHash,
        role,
        courseLevel,
        courseLevels,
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

    return { conflict: false, user: rows[0] };
  });
}

export async function updateUserStatusById(
  id,
  { status, role, updateCourse, courseLevel, courseLevels = [] }
) {
  const { rows } = await pool.query(
    `UPDATE users
     SET status = $1,
         role = COALESCE($2, role),
         course_level = CASE WHEN $3::boolean THEN $4 ELSE course_level END,
         course_levels = CASE WHEN $3::boolean THEN $5::text[] ELSE course_levels END,
         updated_at = NOW()
     WHERE id = $6
     RETURNING id, username, name, email, role, course_level, course_levels, status`,
    [status, role ?? null, updateCourse, courseLevel, courseLevels, id]
  );
  return rows[0] || null;
}

export async function updateUserRoleById(id, role) {
  const { rows } = await pool.query(
    `UPDATE users SET role = $1, status = 'approved', updated_at = NOW()
     WHERE id = $2
     RETURNING id, username, name, email, role, status`,
    [role, id]
  );
  return rows[0] || null;
}

export async function findBatchNamesMap(client, batchIds) {
  if (!batchIds.length) return new Map();
  const { rows } = await client.query('SELECT id, name FROM batches WHERE id = ANY($1::int[])', [
    batchIds,
  ]);
  return new Map(rows.map((b) => [Number(b.id), b.name]));
}

export async function updateUserWithBatches(id, actorUserId, payload, buildBatchChangeSummary) {
  return withTransaction(async (client) => {
    const currentRes = await client.query('SELECT role FROM users WHERE id = $1', [id]);
    if (currentRes.rows.length === 0) {
      return { notFound: true };
    }
    const existingRole = currentRes.rows[0].role;
    const nextRole = payload.role || existingRole;
    const isStudentTeacherSwitch =
      (existingRole === 'student' && nextRole === 'teacher') ||
      (existingRole === 'teacher' && nextRole === 'student');

    const trimmedReason =
      typeof payload.roleChangeReason === 'string' ? payload.roleChangeReason.trim() : '';
    if (isStudentTeacherSwitch && trimmedReason.length < 5) {
      return {
        validationError:
          'Please provide a reason (at least 5 characters) when changing between Student and Teacher.',
      };
    }

    const updateCourse =
      payload.courseLevels !== undefined || payload.courseLevel !== undefined || nextRole !== 'student';
    const normalizedCourseLevels =
      nextRole !== 'student'
        ? []
        : Array.isArray(payload.courseLevels)
          ? payload.courseLevels
          : payload.courseLevel && ['A1', 'A2', 'B1'].includes(payload.courseLevel)
            ? [payload.courseLevel]
            : [];
    const normalizedCourseLevel = normalizedCourseLevels[0] || null;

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
           course_levels = CASE WHEN $10::boolean THEN $12::text[] ELSE course_levels END,
           role_change_reason = CASE WHEN $13::boolean THEN $14 ELSE role_change_reason END,
           role_changed_at = CASE WHEN $13::boolean THEN NOW() ELSE role_changed_at END,
           role_changed_by = CASE WHEN $13::boolean THEN $15 ELSE role_changed_by END,
           updated_at = NOW()
       WHERE id = $16
       RETURNING id, username, name, email, mobile, qualification, address, subject, role, course_level, course_levels, status, role_change_reason, role_changed_at`,
      [
        payload.trimmedName || null,
        payload.trimmedUsername || null,
        payload.trimmedEmail || null,
        payload.trimmedMobile || null,
        payload.qualification?.trim() || null,
        payload.address?.trim() || null,
        payload.subject?.trim() || null,
        payload.role || null,
        payload.status || null,
        updateCourse,
        normalizedCourseLevel,
        normalizedCourseLevels,
        isStudentTeacherSwitch,
        isStudentTeacherSwitch ? trimmedReason : null,
        isStudentTeacherSwitch ? actorUserId || null : null,
        id,
      ]
    );

    if (rows.length === 0) {
      return { notFound: true };
    }

    if (Array.isArray(payload.batchIds)) {
      const memberRole = rows[0].role === 'teacher' ? 'teacher' : 'student';
      const uniqueBatchIds = [...new Set(payload.batchIds.map(Number).filter(Boolean))];
      const prevBatchesRes = await client.query(
        'SELECT batch_id FROM batch_members WHERE user_id = $1',
        [id]
      );
      const prevBatchIds = prevBatchesRes.rows.map((r) => Number(r.batch_id));
      const addedBatchIds = uniqueBatchIds.filter((bId) => !prevBatchIds.includes(bId));
      const removedBatchIds = prevBatchIds.filter((bId) => !uniqueBatchIds.includes(bId));
      const hasBatchChanged = addedBatchIds.length > 0 || removedBatchIds.length > 0;

      const trimmedBatchReason =
        typeof payload.batchChangeReason === 'string' ? payload.batchChangeReason.trim() : '';
      if (hasBatchChanged && trimmedBatchReason.length < 5) {
        return {
          validationError:
            'Please provide a reason (at least 5 characters) when changing assigned batches.',
        };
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
        const allInvolvedIds = [
          ...new Set([...addedBatchIds, ...removedBatchIds, ...uniqueBatchIds]),
        ];
        const nameById = await findBatchNamesMap(client, allInvolvedIds);
        const changeSummary = buildBatchChangeSummary(addedBatchIds, removedBatchIds, nameById);

        if (rows[0].role === 'student' || rows[0].role === 'teacher') {
          await client.query(
            `INSERT INTO notifications (title, message, target_role, target_user_id, created_by)
             VALUES ($1, $2, $3, $4, $5)`,
            [
              'Batch Assignment Updated',
              `Your batch assignment was updated (${changeSummary}). Reason: ${trimmedBatchReason}`,
              rows[0].role,
              rows[0].id,
              actorUserId || null,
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
                  actorUserId || null,
                ]
              );
            }
          }
        }
      }
    }

    return { user: rows[0] };
  });
}

export async function runBulkUserAction(
  targetId,
  actorUserId,
  { action, role, courseLevel, cleanBatchIds, mode, trimmedReason, coursePriority = 'student' },
  buildBatchChangeSummary
) {
  return withTransaction(async (client) => {
    const userRes = await client.query(
      'SELECT id, name, role, status, course_level FROM users WHERE id = $1',
      [targetId]
    );
    if (userRes.rows.length === 0) {
      return { failed: { id: targetId, error: 'User not found' } };
    }
    const target = userRes.rows[0];

    if (action === 'reject') {
      if (targetId === actorUserId) {
        return {
          failed: { id: targetId, name: target.name, error: 'Cannot deactivate your own account' },
        };
      }
      const { rows } = await client.query(
        `UPDATE users SET status = 'rejected', updated_at = NOW() WHERE id = $1 RETURNING id, name, role, status`,
        [targetId]
      );
      return { succeeded: rows[0] };
    }

    if (action === 'approve') {
      const nextCourse = role === 'student' ? courseLevel || 'A1' : null;
      const nextCourses = nextCourse ? [nextCourse] : [];
      const { rows } = await client.query(
        `UPDATE users
         SET status = 'approved', role = $1, course_level = $2, course_levels = $3::text[], updated_at = NOW()
         WHERE id = $4
         RETURNING id, name, role, course_level, course_levels, status`,
        [role, nextCourse, nextCourses, targetId]
      );
      return { succeeded: rows[0] };
    }

    if (action === 'set_course') {
      if (target.role !== 'student') {
        return {
          failed: {
            id: targetId,
            name: target.name,
            error: 'Course level applies only to students',
          },
        };
      }
      const nextCourses = courseLevel ? [courseLevel] : [];
      const { rows } = await client.query(
        `UPDATE users SET course_level = $1, course_levels = $2::text[], updated_at = NOW() WHERE id = $3 RETURNING id, name, role, course_level, course_levels, status`,
        [courseLevel, nextCourses, targetId]
      );
      return { succeeded: rows[0] };
    }

    if (!['student', 'teacher'].includes(target.role)) {
      return {
        failed: {
          id: targetId,
          name: target.name,
          error: 'Only students and teachers can be assigned to batches',
        },
      };
    }

    const memberRole = target.role === 'teacher' ? 'teacher' : 'student';
    const prevRes = await client.query('SELECT batch_id FROM batch_members WHERE user_id = $1', [
      targetId,
    ]);
    const prevBatchIds = prevRes.rows.map((r) => Number(r.batch_id));
    const nextBatchIds =
      mode === 'replace' ? cleanBatchIds : [...new Set([...prevBatchIds, ...cleanBatchIds])];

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

    if (target.role === 'student' && coursePriority === 'batch') {
      await client.query(
        `UPDATE users SET course_level = NULL, course_levels = ARRAY[]::text[], updated_at = NOW() WHERE id = $1`,
        [targetId]
      );
    }

    if (addedBatchIds.length > 0 || removedBatchIds.length > 0) {
      const involvedIds = [...new Set([...addedBatchIds, ...removedBatchIds, ...nextBatchIds])];
      const nameById = await findBatchNamesMap(client, involvedIds);
      const changeSummary = buildBatchChangeSummary(addedBatchIds, removedBatchIds, nameById);

      await client.query(
        `INSERT INTO notifications (title, message, target_role, target_user_id, created_by)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          'Batch Assignment Updated',
          `Your batch assignment was updated (${changeSummary}). Reason: ${trimmedReason}`,
          target.role,
          targetId,
          actorUserId || null,
        ]
      );
    }

    return { succeeded: { id: targetId, name: target.name } };
  });
}
