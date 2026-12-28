import { pool } from '../../../core/config/db.js';
import { toSqlLikePattern } from '../../../core/utils/searchNormalize.js';

export async function listActiveBranches() {
  const { rows } = await pool.query(
    `SELECT id, name, code, is_active
     FROM branches
     WHERE is_active = TRUE
     ORDER BY CASE WHEN code = 'NDD' THEN 0 ELSE 1 END, name ASC`
  );
  return rows;
}

export async function listDynamicCourseLevels() {
  const { rows } = await pool.query(
    `SELECT DISTINCT UPPER(TRIM(level)) AS level
     FROM (
       SELECT level FROM test_categories
       UNION
       SELECT level FROM batch_courses
       UNION
       SELECT level FROM batches
     ) lv
     WHERE level IS NOT NULL AND TRIM(level) <> ''
     ORDER BY level ASC`
  );
  return rows.map((r) => r.level);
}

export async function listBatchesPaginated({ search, branchId, level, status, page, limit }) {
  const conditions = [];
  const params = [];

  if (search) {
    const pattern = toSqlLikePattern(search);
    if (pattern) {
      params.push(pattern);
      conditions.push(
        `(normalize_german_search(b.name) LIKE $${params.length} ESCAPE '\\' OR normalize_german_search(COALESCE(br.name, '')) LIKE $${params.length} ESCAPE '\\' OR normalize_german_search(COALESCE(b.timing, '')) LIKE $${params.length} ESCAPE '\\')`
      );
    }
  }
  if (branchId) {
    params.push(branchId);
    conditions.push(`b.branch_id = $${params.length}`);
  }
  if (level) {
    params.push(level.toUpperCase());
    conditions.push(
      `EXISTS (SELECT 1 FROM batch_courses bc_f WHERE bc_f.batch_id = b.id AND bc_f.level = $${params.length})`
    );
  }
  if (status === 'active') {
    conditions.push(`b.status = 'active'`);
  } else if (status === 'archived') {
    conditions.push(`b.status = 'archived'`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const offset = (page - 1) * limit;

  const countRes = await pool.query(
    `SELECT COUNT(*)::int AS total
     FROM batches b
     LEFT JOIN branches br ON br.id = b.branch_id
     ${whereClause}`,
    params
  );
  const total = countRes.rows[0]?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(Math.max(1, Number(page || 1)), totalPages);
  const safeOffset = (safePage - 1) * limit;

  const dataParams = [...params, limit, safeOffset];
  const { rows } = await pool.query(
    `SELECT b.*,
            br.name AS branch_name,
            br.code AS branch_code,
            COALESCE(
              (SELECT json_agg(bc.level ORDER BY bc.level)
               FROM batch_courses bc WHERE bc.batch_id = b.id),
              '[]'::json
            ) AS enabled_levels,
            (SELECT COUNT(DISTINCT bm.user_id)::int
             FROM batch_members bm
             WHERE bm.batch_id = b.id AND bm.member_role = 'student') AS student_count,
            (SELECT COUNT(DISTINCT bm.user_id)::int
             FROM batch_members bm
             WHERE bm.batch_id = b.id AND bm.member_role = 'teacher') AS teacher_count,
            COALESCE(
              (SELECT json_agg(
                json_build_object(
                  'id', u.id,
                  'name', u.name,
                  'email', u.email,
                  'member_role', bm.member_role
                ) ORDER BY bm.member_role, u.name
              )
              FROM batch_members bm
              JOIN users u ON u.id = bm.user_id
              WHERE bm.batch_id = b.id),
              '[]'::json
            ) AS members
     FROM batches b
     LEFT JOIN branches br ON br.id = b.branch_id
     ${whereClause}
     ORDER BY CASE WHEN b.status = 'active' THEN 0 ELSE 1 END, b.created_at DESC, b.id DESC
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  const summaryRes = await pool.query(
    `SELECT
       (SELECT COUNT(*)::int FROM batches) AS total_batches,
       (SELECT COUNT(*)::int FROM batches WHERE status = 'active') AS active_batches,
       (SELECT COUNT(DISTINCT bm.user_id)::int FROM batch_members bm WHERE bm.member_role = 'student') AS unique_students,
       (SELECT COUNT(DISTINCT bm.user_id)::int FROM batch_members bm WHERE bm.member_role = 'teacher') AS unique_teachers`
  );
  const s = summaryRes.rows[0] || {};

  return {
    data: rows,
    batches: rows,
    summary: {
      totalBatches: s.total_batches || 0,
      activeBatches: s.active_batches || 0,
      uniqueStudents: s.unique_students || 0,
      uniqueTeachers: s.unique_teachers || 0,
    },
    pagination: {
      page: safePage,
      limit,
      total,
      totalPages,
    },
  };
}

export async function findBatchDetailsById(batchId) {
  const { rows } = await pool.query(
    `SELECT b.*,
            br.name AS branch_name,
            br.code AS branch_code
     FROM batches b
     LEFT JOIN branches br ON br.id = b.branch_id
     WHERE b.id = $1`,
    [batchId]
  );
  if (rows.length === 0) return null;
  const batch = rows[0];

  const [coursesRes, schedulesRes, membersRes, auditRes] = await Promise.all([
    pool.query(
      `SELECT level FROM batch_courses WHERE batch_id = $1 ORDER BY level ASC`,
      [batchId]
    ),
    pool.query(
      `SELECT id, batch_id, level, days_of_week,
              TO_CHAR(start_time, 'HH24:MI') AS start_time,
              TO_CHAR(end_time, 'HH24:MI') AS end_time,
              created_at
       FROM batch_schedules
       WHERE batch_id = $1
       ORDER BY level ASC, start_time ASC`,
      [batchId]
    ),
    pool.query(
      `SELECT u.id, u.name, u.email, u.username, u.mobile, u.role, u.status,
              u.branch_id, br.name AS branch_name,
              bm.member_role, bm.assigned_at,
              COALESCE(
                (SELECT json_agg(bmc.level ORDER BY bmc.level)
                 FROM batch_member_courses bmc
                 WHERE bmc.batch_id = bm.batch_id AND bmc.user_id = bm.user_id),
                '[]'::json
              ) AS assigned_levels,
              COALESCE(
                (SELECT json_agg(json_build_object('id', ob.id, 'name', ob.name, 'status', ob.status) ORDER BY ob.name)
                 FROM batch_members obm
                 JOIN batches ob ON ob.id = obm.batch_id
                 WHERE obm.user_id = u.id AND obm.batch_id <> bm.batch_id),
                '[]'::json
              ) AS other_batches
       FROM batch_members bm
       JOIN users u ON u.id = bm.user_id
       LEFT JOIN branches br ON br.id = u.branch_id
       WHERE bm.batch_id = $1
       ORDER BY bm.member_role ASC, u.name ASC`,
      [batchId]
    ),
    pool.query(
      `SELECT bal.id, bal.batch_id, bal.action, bal.details, bal.reason, bal.created_at,
              actor.name AS actor_name,
              target.name AS target_user_name,
              target.email AS target_user_email
       FROM batch_audit_logs bal
       LEFT JOIN users actor ON actor.id = bal.actor_id
       LEFT JOIN users target ON target.id = bal.target_user_id
       WHERE bal.batch_id = $1
       ORDER BY bal.created_at DESC
       LIMIT 100`,
      [batchId]
    ),
  ]);

  return {
    ...batch,
    enabled_levels: coursesRes.rows.map((r) => r.level),
    schedules: schedulesRes.rows,
    members: membersRes.rows,
    activity: auditRes.rows,
  };
}

export async function insertAuditLog(client, { batchId, actorId, action, targetUserId = null, details = {}, reason = null }) {
  await client.query(
    `INSERT INTO batch_audit_logs (batch_id, actor_id, action, target_user_id, details, reason)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6)`,
    [batchId, actorId || null, action, targetUserId, JSON.stringify(details), reason || null]
  );
}

export async function findUserForBatchAssignment(client, userId) {
  const { rows } = await client.query(
    `SELECT u.id, u.name, u.email, u.role, u.status, u.branch_id,
            br.name AS branch_name,
            COALESCE(
              (SELECT array_agg(tb.branch_id) FROM teacher_branches tb WHERE tb.user_id = u.id),
              ARRAY[]::integer[]
            ) AS authorized_branch_ids
     FROM users u
     LEFT JOIN branches br ON br.id = u.branch_id
     WHERE u.id = $1`,
    [userId]
  );
  return rows[0] || null;
}

export async function findScheduleConflictsForMember(client, userId, targetBatchId) {
  const { rows } = await client.query(
    `SELECT
       req_b.id AS requested_batch_id,
       req_b.name AS requested_batch_name,
       req_s.level AS requested_level,
       req_s.days_of_week AS requested_days,
       TO_CHAR(req_s.start_time, 'HH24:MI') AS requested_start,
       TO_CHAR(req_s.end_time, 'HH24:MI') AS requested_end,
       ex_b.id AS existing_batch_id,
       ex_b.name AS existing_batch_name,
       ex_s.level AS existing_level,
       ex_s.days_of_week AS existing_days,
       TO_CHAR(ex_s.start_time, 'HH24:MI') AS existing_start,
       TO_CHAR(ex_s.end_time, 'HH24:MI') AS existing_end
     FROM batch_schedules req_s
     JOIN batches req_b ON req_b.id = req_s.batch_id
     JOIN batch_members bm ON bm.user_id = $1 AND bm.batch_id <> req_s.batch_id
     JOIN batches ex_b ON ex_b.id = bm.batch_id AND ex_b.status = 'active'
     JOIN batch_schedules ex_s ON ex_s.batch_id = ex_b.id
     WHERE req_s.batch_id = $2
       AND req_s.days_of_week && ex_s.days_of_week
       AND req_s.start_time < ex_s.end_time
       AND ex_s.start_time < req_s.end_time`,
    [userId, targetBatchId]
  );

  return rows.map((r) => ({
    existingBatchId: r.existing_batch_id,
    existingBatchName: r.existing_batch_name,
    existingLevel: r.existing_level,
    existingTime: `${r.existing_start} - ${r.existing_end}`,
    requestedBatchId: r.requested_batch_id,
    requestedBatchName: r.requested_batch_name,
    requestedLevel: r.requested_level,
    requestedTime: `${r.requested_start} - ${r.requested_end}`,
    overlappingDays: (r.requested_days || []).filter((d) => (r.existing_days || []).includes(d)),
  }));
}

export async function findScheduleConflictsForNewSlot(client, batchId, { daysOfWeek, startTime, endTime }) {
  const { rows } = await client.query(
    `SELECT
       u.id AS user_id,
       u.name AS user_name,
       bm.member_role,
       ex_b.id AS existing_batch_id,
       ex_b.name AS existing_batch_name,
       ex_s.level AS existing_level,
       ex_s.days_of_week AS existing_days,
       TO_CHAR(ex_s.start_time, 'HH24:MI') AS existing_start,
       TO_CHAR(ex_s.end_time, 'HH24:MI') AS existing_end
     FROM batch_members bm
     JOIN users u ON u.id = bm.user_id
     JOIN batch_members other_bm ON other_bm.user_id = u.id AND other_bm.batch_id <> $1
     JOIN batches ex_b ON ex_b.id = other_bm.batch_id AND ex_b.status = 'active'
     JOIN batch_schedules ex_s ON ex_s.batch_id = ex_b.id
     WHERE bm.batch_id = $1
       AND ex_s.days_of_week && $2::text[]
       AND ex_s.start_time < $4::time
       AND $3::time < ex_s.end_time`,
    [batchId, daysOfWeek, startTime, endTime]
  );

  return rows.map((r) => ({
    userId: r.user_id,
    userName: r.user_name,
    memberRole: r.member_role,
    existingBatchId: r.existing_batch_id,
    existingBatchName: r.existing_batch_name,
    existingLevel: r.existing_level,
    existingTime: `${r.existing_start} - ${r.existing_end}`,
    overlappingDays: daysOfWeek.filter((d) => (r.existing_days || []).includes(d)),
  }));
}
