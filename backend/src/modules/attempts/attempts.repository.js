import { pool } from '../../config/db.js';

export async function findFinalizedSessionAttempt(userId, sessionId) {
  const { rows } = await pool.query(
    `SELECT *
     FROM attempts
     WHERE user_id = $1
       AND session_id = $2
       AND status IN ('submitted', 'pending_review', 'graded')
     ORDER BY submitted_at DESC NULLS LAST, started_at DESC
     LIMIT 1`,
    [userId, sessionId]
  );
  return rows[0] || null;
}

export async function findActiveAttempt({ userId, paperId, sessionId, mode }) {
  const params = [userId, paperId, mode];
  let sessionCond = 'AND a.session_id IS NULL';
  if (sessionId) {
    params.push(sessionId);
    sessionCond = `AND a.session_id = $${params.length}`;
  }
  const { rows } = await pool.query(
    `SELECT *
     FROM attempts a
     WHERE a.user_id = $1
       AND a.paper_id = $2
       AND a.mode = $3
       ${sessionCond}
       AND a.status = 'in_progress'
     ORDER BY a.started_at DESC
     LIMIT 1`,
    params
  );
  return rows[0] || null;
}

export async function insertAttempt({ userId, paperId, sessionId, mode }) {
  const { rows } = await pool.query(
    `INSERT INTO attempts (user_id, paper_id, session_id, mode, status, responses_json)
     VALUES ($1, $2, $3, $4, 'in_progress', '{}'::jsonb)
     RETURNING *`,
    [userId, paperId, sessionId || null, mode]
  );
  return rows[0];
}

export async function findAttemptById(attemptId) {
  const { rows } = await pool.query(
    `SELECT
       a.*,
       u.name AS student_name,
       u.email AS student_email,
       tp.name AS paper_name,
       tp.level AS paper_level,
       es.batch_id,
       b.name AS batch_name,
       es.start_time AS session_start_time,
       es.end_time AS session_end_time,
       gu.name AS graded_by_name
     FROM attempts a
     INNER JOIN users u ON u.id = a.user_id
     LEFT JOIN test_papers tp ON tp.id = a.paper_id
     LEFT JOIN exam_sessions es ON es.id = a.session_id
     LEFT JOIN batches b ON b.id = es.batch_id
     LEFT JOIN users gu ON gu.id = a.graded_by
     WHERE a.id = $1`,
    [attemptId]
  );
  return rows[0] || null;
}

export async function updateAttemptModule({
  attemptId,
  responsesJson,
  objectiveScore,
  objectiveMax,
  nextStatus,
  markSubmitted,
}) {
  const { rows } = await pool.query(
    `UPDATE attempts
     SET
       responses_json = $2::jsonb,
       objective_score = COALESCE($3, objective_score),
       objective_max = COALESCE($4, objective_max),
       status = $5,
       submitted_at = CASE WHEN $6 THEN NOW() ELSE submitted_at END
     WHERE id = $1
     RETURNING *`,
    [
      attemptId,
      JSON.stringify(responsesJson),
      objectiveScore,
      objectiveMax,
      nextStatus,
      Boolean(markSubmitted),
    ]
  );
  return rows[0] || null;
}

export async function findMyAttempts(userId) {
  const { rows } = await pool.query(
    `SELECT
       a.id,
       a.paper_id,
       tp.name AS paper_name,
       tp.level AS paper_level,
       a.session_id,
       a.mode,
       a.status,
       a.objective_score,
       a.objective_max,
       a.writing_score,
       a.writing_max,
       a.writing_feedback,
       a.warning_count,
       a.started_at,
       a.submitted_at,
       a.graded_at
     FROM attempts a
     LEFT JOIN test_papers tp ON tp.id = a.paper_id
     WHERE a.user_id = $1
     ORDER BY a.started_at DESC`,
    [userId]
  );
  return rows;
}

export async function findWritingReviewQueue({ userId, role }) {
  const params = [];
  let roleFilter = '';
  if (role === 'teacher') {
    params.push(userId);
    roleFilter = `AND (
      EXISTS (
        SELECT 1 FROM exam_sessions es
        INNER JOIN batch_members tm ON tm.batch_id = es.batch_id
        WHERE es.id = a.session_id AND tm.user_id = $1 AND tm.member_role = 'teacher'
      )
      OR EXISTS (
        SELECT 1 FROM batch_members sm
        INNER JOIN batch_members tm ON tm.batch_id = sm.batch_id
        WHERE sm.user_id = a.user_id AND sm.member_role = 'student'
          AND tm.user_id = $1 AND tm.member_role = 'teacher'
      )
    )`;
  }

  const { rows } = await pool.query(
    `SELECT
       a.id,
       a.user_id,
       u.name AS student_name,
       u.email AS student_email,
       a.paper_id,
       tp.name AS paper_name,
       tp.level AS paper_level,
       a.session_id,
       b.name AS batch_name,
       a.mode,
       a.status,
       a.responses_json -> 'writing' AS writing_response,
       a.objective_score,
       a.objective_max,
       a.writing_score,
       a.writing_max,
       a.writing_feedback,
       a.warning_count,
       a.started_at,
       a.submitted_at
     FROM attempts a
     INNER JOIN users u ON u.id = a.user_id
     LEFT JOIN test_papers tp ON tp.id = a.paper_id
     LEFT JOIN exam_sessions es ON es.id = a.session_id
     LEFT JOIN batches b ON b.id = es.batch_id
     WHERE a.status IN ('pending_review', 'graded')
       ${roleFilter}
     ORDER BY
       CASE WHEN a.status = 'pending_review' THEN 0 ELSE 1 END,
       a.submitted_at DESC NULLS LAST,
       a.started_at DESC`,
    params
  );
  return rows;
}

export async function appendAttemptWarning(attemptId, reason) {
  const event = JSON.stringify([{ reason, at: new Date().toISOString() }]);
  const { rows } = await pool.query(
    `UPDATE attempts
     SET
       warning_count = COALESCE(warning_count, 0) + 1,
       warning_events = COALESCE(warning_events, '[]'::jsonb) || $2::jsonb
     WHERE id = $1
     RETURNING id, warning_count, warning_events`,
    [attemptId, event]
  );
  return rows[0] || null;
}

export async function gradeAttemptWriting({
  attemptId,
  writingScore,
  writingMax,
  writingFeedback,
  gradedBy,
}) {
  const { rows } = await pool.query(
    `UPDATE attempts
     SET
       writing_score = $2,
       writing_max = COALESCE($3, writing_max),
       writing_feedback = $4,
       graded_by = $5,
       graded_at = NOW(),
       status = 'graded'
     WHERE id = $1
     RETURNING *`,
    [attemptId, writingScore, writingMax || null, writingFeedback || null, gradedBy]
  );
  return rows[0] || null;
}

export async function findAllAttempts({ userId, role }) {
  const params = [];
  let roleFilter = '';
  if (role === 'teacher') {
    params.push(userId);
    roleFilter = `WHERE (
      EXISTS (
        SELECT 1 FROM exam_sessions es2
        INNER JOIN batch_members tm ON tm.batch_id = es2.batch_id
        WHERE es2.id = a.session_id AND tm.user_id = $1 AND tm.member_role = 'teacher'
      )
      OR EXISTS (
        SELECT 1 FROM batch_members sm
        INNER JOIN batch_members tm ON tm.batch_id = sm.batch_id
        WHERE sm.user_id = a.user_id AND sm.member_role = 'student'
          AND tm.user_id = $1 AND tm.member_role = 'teacher'
      )
    )`;
  }

  const { rows } = await pool.query(
    `SELECT
       a.id,
       a.user_id,
       u.name AS student_name,
       u.email AS student_email,
       a.paper_id,
       tp.name AS paper_name,
       tp.level AS paper_level,
       a.session_id,
       b.name AS batch_name,
       a.mode,
       a.status,
       a.objective_score,
       a.objective_max,
       a.writing_score,
       a.writing_max,
       a.writing_feedback,
       a.warning_count,
       a.started_at,
       a.submitted_at,
       a.graded_at
     FROM attempts a
     INNER JOIN users u ON u.id = a.user_id
     LEFT JOIN test_papers tp ON tp.id = a.paper_id
     LEFT JOIN exam_sessions es ON es.id = a.session_id
     LEFT JOIN batches b ON b.id = es.batch_id
     ${roleFilter}
     ORDER BY a.submitted_at DESC NULLS LAST, a.started_at DESC`,
    params
  );
  return rows;
}

export async function isTeacherForAttempt(teacherId, attempt) {
  const { rows } = await pool.query(
    `SELECT 1 FROM batch_members sm
     INNER JOIN batch_members tm ON tm.batch_id = sm.batch_id
     WHERE sm.user_id = $1 AND sm.member_role = 'student'
       AND tm.user_id = $2 AND tm.member_role = 'teacher'
     LIMIT 1`,
    [attempt.user_id, teacherId]
  );
  return rows.length > 0;
}
