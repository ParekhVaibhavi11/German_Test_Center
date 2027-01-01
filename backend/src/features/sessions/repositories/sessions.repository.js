import { pool, withTransaction } from '../../../core/config/db.js';
import { toSqlLikePattern } from '../../../core/utils/searchNormalize.js';

export async function findBatchesSummary({ userId, role, search }) {
  const params = [];
  const conditions = [];

  if (role === 'teacher') {
    params.push(userId);
    conditions.push(`EXISTS (
      SELECT 1 FROM batch_members tm
      WHERE tm.batch_id = b.id AND tm.user_id = $${params.length} AND tm.member_role = 'teacher'
    )`);
  }

  if (search) {
    const pattern = toSqlLikePattern(search);
    if (pattern) {
      params.push(pattern);
      conditions.push(
        `(normalize_german_search(b.name) LIKE $${params.length} ESCAPE '\\' OR normalize_german_search(b.level) LIKE $${params.length} ESCAPE '\\')`
      );
    }
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const { rows } = await pool.query(
    `SELECT
       b.id,
       b.name,
       b.level,
       b.branch_id,
       br.name AS branch_name,
       b.timing,
       b.status,
       b.is_active,
       COALESCE(
         (SELECT json_agg(bc.level ORDER BY bc.level)
          FROM batch_courses bc WHERE bc.batch_id = b.id),
         '[]'::json
       ) AS enabled_levels,
       (
         SELECT COUNT(DISTINCT sm.user_id)::int FROM batch_members sm
         WHERE sm.batch_id = b.id AND sm.member_role = 'student'
       ) AS student_count,
       (
         SELECT COUNT(*)::int FROM exam_sessions es
         WHERE es.batch_id = b.id
       ) AS exam_count,
       (
         SELECT COUNT(*)::int FROM exam_sessions es
         WHERE es.batch_id = b.id
           AND es.status <> 'cancelled'
           AND es.is_active = TRUE
           AND es.start_time <= NOW()
           AND es.end_time > NOW()
       ) AS open_exam_count,
       (
         SELECT COUNT(*)::int FROM exam_sessions es
         WHERE es.batch_id = b.id
           AND es.status <> 'cancelled'
           AND es.is_active = TRUE
           AND es.start_time > NOW()
       ) AS upcoming_exam_count,
       (
         SELECT MIN(es.start_time) FROM exam_sessions es
         WHERE es.batch_id = b.id
           AND es.status <> 'cancelled'
           AND es.is_active = TRUE
           AND es.end_time > NOW()
       ) AS next_exam_at,
       (
         SELECT MAX(es.start_time) FROM exam_sessions es
         WHERE es.batch_id = b.id
       ) AS latest_exam_at,
       (
         SELECT COUNT(*)::int FROM attempts a
         INNER JOIN exam_sessions es ON es.id = a.session_id
         WHERE es.batch_id = b.id
           AND a.mode = 'exam'
           AND a.status = 'pending_review'
       ) AS pending_count
     FROM batches b
     LEFT JOIN branches br ON br.id = b.branch_id
     ${whereSql}
     ORDER BY CASE WHEN b.status = 'active' THEN 0 ELSE 1 END, b.created_at DESC, b.id DESC`,
    params
  );

  const summary = {
    totalBatches: rows.length,
    totalExams: rows.reduce((acc, r) => acc + (r.exam_count || 0), 0),
    activeExams: rows.reduce((acc, r) => acc + (r.open_exam_count || 0) + (r.upcoming_exam_count || 0), 0),
    uniqueStudents: 0,
  };

  const uniqueRes = await pool.query(
    role === 'teacher'
      ? `SELECT COUNT(DISTINCT sm.user_id)::int AS cnt
         FROM batch_members sm
         WHERE sm.member_role = 'student'
           AND EXISTS (
             SELECT 1 FROM batch_members tm
             WHERE tm.batch_id = sm.batch_id AND tm.user_id = $1 AND tm.member_role = 'teacher'
           )`
      : `SELECT COUNT(DISTINCT sm.user_id)::int AS cnt
         FROM batch_members sm
         WHERE sm.member_role = 'student'`,
    role === 'teacher' ? [userId] : []
  );
  summary.uniqueStudents = uniqueRes.rows[0]?.cnt || 0;

  return { batches: rows, summary };
}

export async function isTeacherInBatch(teacherId, batchId) {
  const { rows } = await pool.query(
    `SELECT 1 FROM batch_members
     WHERE batch_id = $1 AND user_id = $2 AND member_role = 'teacher'
     LIMIT 1`,
    [batchId, teacherId]
  );
  return rows.length > 0;
}

export async function findBatchById(batchId) {
  const { rows } = await pool.query(
    `SELECT
       b.id,
       b.name,
       b.level,
       b.branch_id,
       br.name AS branch_name,
       b.timing,
       b.status,
       b.is_active,
       COALESCE(
         (SELECT json_agg(bc.level ORDER BY bc.level)
          FROM batch_courses bc WHERE bc.batch_id = b.id),
         '[]'::json
       ) AS enabled_levels,
       (
         SELECT COUNT(DISTINCT sm.user_id)::int FROM batch_members sm
         WHERE sm.batch_id = b.id AND sm.member_role = 'student'
       ) AS student_count
     FROM batches b
     LEFT JOIN branches br ON br.id = b.branch_id
     WHERE b.id = $1`,
    [batchId]
  );
  return rows[0] || null;
}

export async function findPaperById(paperId) {
  const { rows } = await pool.query(
    `SELECT tp.id, tp.name, tp.level, tp.status, tp.usage_mode, tc.slug AS category_slug
     FROM test_papers tp
     LEFT JOIN test_categories tc ON tc.id = tp.category_id
     WHERE tp.id = $1`,
    [paperId]
  );
  return rows[0] || null;
}

export async function findSessionsByBatch(batchId, { status, search } = {}) {
  const params = [batchId];
  const conditions = ['es.batch_id = $1'];

  if (search) {
    const pattern = toSqlLikePattern(search);
    if (pattern) {
      params.push(pattern);
      conditions.push(
        `(normalize_german_search(COALESCE(es.title, tp.name, es.paper_id, '')) LIKE $${params.length} ESCAPE '\\'
          OR normalize_german_search(COALESCE(es.paper_id, '')) LIKE $${params.length} ESCAPE '\\')`
      );
    }
  }

  const effectiveStatusSql = `
    CASE
      WHEN es.status = 'cancelled' OR es.is_active = FALSE THEN 'cancelled'
      WHEN NOW() < es.start_time THEN 'upcoming'
      WHEN NOW() >= es.start_time AND NOW() <= es.end_time THEN 'open'
      ELSE 'ended'
    END
  `;

  if (status && status !== 'all') {
    params.push(status);
    conditions.push(`(${effectiveStatusSql}) = $${params.length}`);
  }

  const { rows } = await pool.query(
    `SELECT
       es.id,
       es.batch_id,
       es.paper_id,
       COALESCE(NULLIF(es.title, ''), tp.name, es.paper_id) AS title,
       tp.name AS paper_name,
       tp.level AS paper_level,
       es.start_time,
       es.end_time,
       es.duration_minutes,
       es.status AS raw_status,
       es.is_active,
       ${effectiveStatusSql} AS status,
       (
         SELECT COUNT(*)::int FROM batch_members sm
         WHERE sm.batch_id = es.batch_id AND sm.member_role = 'student'
       ) AS participant_count,
       (
         SELECT COUNT(DISTINCT a.user_id)::int
         FROM attempts a
         INNER JOIN batch_members sm ON sm.batch_id = es.batch_id AND sm.user_id = a.user_id AND sm.member_role = 'student'
         WHERE a.session_id = es.id
           AND a.status IN ('submitted', 'pending_review', 'graded')
       ) AS completed_count,
       GREATEST(
         0,
         (
           SELECT COUNT(*)::int FROM batch_members sm
           WHERE sm.batch_id = es.batch_id AND sm.member_role = 'student'
         ) - (
           SELECT COUNT(DISTINCT a.user_id)::int
           FROM attempts a
           INNER JOIN batch_members sm ON sm.batch_id = es.batch_id AND sm.user_id = a.user_id AND sm.member_role = 'student'
           WHERE a.session_id = es.id
             AND a.status IN ('submitted', 'pending_review', 'graded')
         )
       )::int AS pending_count,
       u.name AS created_by_name,
       es.created_at
     FROM exam_sessions es
     LEFT JOIN test_papers tp ON tp.id = es.paper_id
     LEFT JOIN users u ON u.id = es.created_by
     WHERE ${conditions.join(' AND ')}
     ORDER BY es.start_time DESC, es.id DESC`,
    params
  );

  return rows;
}

export async function findSessionCountsByBatch(batchId) {
  const { rows } = await pool.query(
    `SELECT
       COUNT(*)::int AS all,
       COUNT(*) FILTER (WHERE status <> 'cancelled' AND is_active = TRUE AND NOW() < start_time)::int AS upcoming,
       COUNT(*) FILTER (WHERE status <> 'cancelled' AND is_active = TRUE AND NOW() >= start_time AND NOW() <= end_time)::int AS open,
       COUNT(*) FILTER (WHERE status <> 'cancelled' AND is_active = TRUE AND NOW() > end_time)::int AS ended,
       COUNT(*) FILTER (WHERE status = 'cancelled' OR is_active = FALSE)::int AS cancelled
     FROM exam_sessions
     WHERE batch_id = $1`,
    [batchId]
  );
  return rows[0] || { all: 0, upcoming: 0, open: 0, ended: 0, cancelled: 0 };
}

export async function insertSession({ batchId, paperId, title, startTime, endTime, durationMinutes, createdBy }) {
  const { rows } = await pool.query(
    `INSERT INTO exam_sessions (batch_id, paper_id, title, start_time, end_time, duration_minutes, status, is_active, created_by)
     VALUES ($1, $2, $3, $4, $5, $6, 'scheduled', TRUE, $7)
     RETURNING id, batch_id, paper_id, title, start_time, end_time, duration_minutes, status, is_active, created_at`,
    [batchId, paperId, title || null, startTime, endTime, durationMinutes, createdBy]
  );
  return rows[0];
}

export async function findSessionById(sessionId) {
  const { rows } = await pool.query(
    `SELECT id, batch_id, paper_id, title, start_time, end_time, duration_minutes, status, is_active
     FROM exam_sessions
     WHERE id = $1`,
    [sessionId]
  );
  return rows[0] || null;
}

export async function cancelSessionById(sessionId) {
  const { rows } = await pool.query(
    `UPDATE exam_sessions
     SET status = 'cancelled', is_active = FALSE, updated_at = NOW()
     WHERE id = $1
     RETURNING id, batch_id, paper_id, status, is_active, updated_at`,
    [sessionId]
  );
  return rows[0] || null;
}

export async function updateSessionById(sessionId, { paperId, title, startTime, endTime, durationMinutes }) {
  const { rows } = await pool.query(
    `UPDATE exam_sessions
     SET paper_id = COALESCE($2, paper_id),
         title = $3,
         start_time = $4,
         end_time = $5,
         duration_minutes = $6,
         updated_at = NOW()
     WHERE id = $1
     RETURNING id, batch_id, paper_id, title, start_time, end_time, duration_minutes, status, is_active, updated_at`,
    [sessionId, paperId || null, title || null, startTime, endTime, durationMinutes]
  );
  return rows[0] || null;
}

export async function deleteSessionPermanentlyById(sessionId) {
  return withTransaction(async (client) => {
    await client.query(`DELETE FROM attempts WHERE session_id = $1`, [sessionId]);
    const { rows } = await client.query(
      `DELETE FROM exam_sessions WHERE id = $1 RETURNING id, batch_id, paper_id`,
      [sessionId]
    );
    return rows[0] || null;
  });
}

export async function findStudentSessions(studentId) {
  const { rows } = await pool.query(
    `SELECT
       es.id,
       es.batch_id,
       b.name AS batch_name,
       b.level AS batch_level,
       es.paper_id,
       COALESCE(NULLIF(es.title, ''), tp.name, es.paper_id) AS title,
       tp.level AS paper_level,
       es.start_time,
       es.end_time,
       es.duration_minutes,
       CASE
         WHEN es.status = 'cancelled' OR es.is_active = FALSE THEN 'cancelled'
         WHEN NOW() < es.start_time THEN 'upcoming'
         WHEN NOW() >= es.start_time AND NOW() <= es.end_time THEN 'open'
         ELSE 'ended'
       END AS status,
       att.status AS attempt_status,
       att.started_at AS attempt_started_at,
       att.submitted_at AS attempt_submitted_at,
       CASE
         WHEN att.status IS NOT NULL THEN TRUE
         ELSE FALSE
       END AS attended
     FROM exam_sessions es
     INNER JOIN batch_members bm
       ON bm.batch_id = es.batch_id AND bm.user_id = $1 AND bm.member_role = 'student'
     INNER JOIN batches b ON b.id = es.batch_id
     LEFT JOIN test_papers tp ON tp.id = es.paper_id
     LEFT JOIN LATERAL (
       SELECT a.status, a.started_at, a.submitted_at
       FROM attempts a
       WHERE a.user_id = $1
         AND (a.session_id = es.id)
       ORDER BY a.started_at DESC
       LIMIT 1
     ) att ON TRUE
     ORDER BY
       CASE
         WHEN es.status = 'cancelled' OR es.is_active = FALSE THEN 3
         WHEN NOW() >= es.start_time AND NOW() <= es.end_time THEN 0
         WHEN NOW() < es.start_time THEN 1
         ELSE 2
       END,
       es.start_time ASC`,
    [studentId]
  );
  return rows;
}

export async function findSessionDetailById(sessionId) {
  const { rows } = await pool.query(
    `SELECT
       es.id,
       es.batch_id,
       b.name AS batch_name,
       b.level AS batch_level,
       es.paper_id,
       COALESCE(NULLIF(es.title, ''), tp.name, es.paper_id) AS title,
       tp.level AS paper_level,
       es.start_time,
       es.end_time,
       es.duration_minutes,
       CASE
         WHEN es.status = 'cancelled' OR es.is_active = FALSE THEN 'cancelled'
         WHEN NOW() < es.start_time THEN 'upcoming'
         WHEN NOW() >= es.start_time AND NOW() <= es.end_time THEN 'open'
         ELSE 'ended'
       END AS status
     FROM exam_sessions es
     INNER JOIN batches b ON b.id = es.batch_id
     LEFT JOIN test_papers tp ON tp.id = es.paper_id
     WHERE es.id = $1`,
    [sessionId]
  );
  return rows[0] || null;
}

export async function findSessionParticipants(sessionId) {
  const { rows } = await pool.query(
    `SELECT
       u.id AS student_id,
       u.name AS student_name,
       u.email AS student_email,
       att.id AS attempt_id,
       att.status AS attempt_status,
       att.started_at,
       att.submitted_at,
       att.objective_score,
       att.objective_max,
       att.writing_score,
       att.writing_max,
       att.responses_json,
       COALESCE(att.warning_count, 0) AS warning_count,
       CASE
         WHEN att.status IS NOT NULL THEN 'attended'
         ELSE 'not_attended'
       END AS attendance_status
     FROM exam_sessions es
     INNER JOIN batch_members bm
       ON bm.batch_id = es.batch_id AND bm.member_role = 'student'
     INNER JOIN users u ON u.id = bm.user_id
     LEFT JOIN LATERAL (
       SELECT
         a.id,
         a.status,
         a.started_at,
         a.submitted_at,
         a.objective_score,
         a.objective_max,
         a.writing_score,
         a.writing_max,
         a.responses_json,
         a.warning_count
       FROM attempts a
       WHERE a.user_id = u.id AND a.session_id = es.id
       ORDER BY a.started_at DESC
       LIMIT 1
     ) att ON TRUE
     WHERE es.id = $1
     ORDER BY u.name ASC`,
    [sessionId]
  );
  return rows;
}

export async function findParticipantResult(sessionId, studentId) {
  const { rows } = await pool.query(
    `SELECT
       u.id AS student_id,
       u.name AS student_name,
       u.email AS student_email,
       a.id AS attempt_id,
       a.paper_id,
       tp.name AS paper_name,
       tp.level AS paper_level,
       a.mode,
       a.status AS attempt_status,
       a.status,
       a.started_at,
       a.submitted_at,
       a.objective_score,
       a.objective_max,
       a.writing_score,
       a.writing_max,
       a.writing_feedback,
       a.responses_json,
       COALESCE(a.warning_count, 0) AS warning_count,
       COALESCE(a.warning_events, '[]'::jsonb) AS warning_events,
       a.graded_at
     FROM attempts a
     INNER JOIN users u ON u.id = a.user_id
     LEFT JOIN test_papers tp ON tp.id = a.paper_id
     WHERE a.session_id = $1 AND a.user_id = $2
     ORDER BY a.started_at DESC
     LIMIT 1`,
    [sessionId, studentId]
  );
  return rows[0] || null;
}
