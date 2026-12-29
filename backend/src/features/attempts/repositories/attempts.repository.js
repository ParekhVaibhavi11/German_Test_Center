import { pool } from '../../../core/config/db.js';
import { toSqlLikePattern } from '../../../core/utils/searchNormalize.js';

export async function attemptPaper(id, client = pool) {
  const { rows } = await client.query('SELECT bundle FROM attempt_papers WHERE attempt_id=$1', [id]);
  return rows[0]?.bundle;
}

export async function storePaper(client, id, bundle) {
  await client.query('INSERT INTO attempt_papers(attempt_id,bundle) VALUES($1,$2)', [id, bundle]);
}

export async function findPractice(client, userId, paperId, target) {
  await client.query('SELECT id FROM users WHERE id=$1 FOR NO KEY UPDATE', [userId]);
  const { rows } = await client.query(
    `SELECT a.* FROM attempts a LEFT JOIN attempt_papers p ON p.attempt_id=a.id
     WHERE a.user_id=$1 AND a.paper_id=$2 AND a.status='in_progress' AND a.mode='practice'
       AND (p.bundle->>'targetModule') IS NOT DISTINCT FROM $3::text
     ORDER BY a.id DESC LIMIT 1 FOR UPDATE OF a`, [userId, paperId, target ?? null]);
  return rows[0];
}

export async function correctionRows(client, paperId) {
  const { rows } = await client.query(
    'SELECT module, question_id, correction_json FROM question_corrections WHERE test_id=$1', [paperId]);
  return rows;
}

export async function pendingExam(userId, paperId, client = pool) {
  const { rowCount } = await client.query(
    `SELECT 1 FROM exam_sessions es JOIN batch_members bm ON bm.batch_id=es.batch_id
     WHERE bm.user_id=$1 AND es.paper_id=$2 AND es.is_active AND es.status <> 'cancelled'
       AND es.end_time >= NOW() LIMIT 1`, [userId, paperId]);
  return rowCount > 0;
}

export async function lockAdmission(client, userId, sessionId) {
  // Serialize this student's starts before reading attempts in a fresh statement.
  const student = await client.query(
    `SELECT id FROM users WHERE id = $1 AND role = 'student' AND status = 'approved'
     FOR NO KEY UPDATE`, [userId]
  );
  if (!student.rowCount) return null;
  const { rows } = await client.query(
    `SELECT es.paper_id, es.is_active, es.status,
            clock_timestamp() BETWEEN es.start_time AND es.end_time AS is_open
     FROM exam_sessions es
     JOIN batch_members bm ON bm.batch_id = es.batch_id
     WHERE bm.user_id = $1 AND bm.member_role = 'student' AND es.id = $2
     FOR SHARE OF es, bm`,
    [userId, sessionId]
  );
  return rows[0] || null;
}

export async function lockSessionAttempts(client, userId, sessionId) {
  const { rows } = await client.query(
    `SELECT * FROM attempts WHERE user_id = $1 AND session_id = $2 AND mode = 'exam'
     ORDER BY id LIMIT 2 FOR UPDATE`, [userId, sessionId]
  );
  return rows;
}

export async function lockAttempt(client, id) {
  const { rows } = await client.query('SELECT * FROM attempts WHERE id = $1 FOR UPDATE', [id]);
  return rows[0];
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

export async function insertAttempt({ userId, paperId, sessionId, mode }, client = pool) {
  const { rows } = await client.query(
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
}, client) {
  const { rows } = await client.query(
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
  questionMarks,
  gradedBy,
}) {
  const { rows } = await pool.query(
    `UPDATE attempts
     SET
       writing_score = $2,
       writing_max = COALESCE($3, writing_max),
       writing_feedback = $4,
       responses_json = CASE
         WHEN $5::jsonb IS NOT NULL THEN
           jsonb_set(
             COALESCE(responses_json, '{}'::jsonb),
             '{writing}',
             COALESCE(responses_json->'writing', '{}'::jsonb) || jsonb_build_object('questionMarks', $5::jsonb),
             true
           )
         ELSE responses_json
       END,
       graded_by = $6,
       graded_at = NOW(),
       status = 'graded'
     WHERE id = $1
     RETURNING *`,
    [
      attemptId,
      writingScore,
      writingMax || null,
      writingFeedback || null,
      questionMarks ? JSON.stringify(questionMarks) : null,
      gradedBy,
    ]
  );
  return rows[0] || null;
}

export async function findAllAttempts({ userId, role }) {
  const params = [];
  let roleFilter = '';
  if (role === 'admin') {
    roleFilter = `WHERE a.mode = 'exam'`;
  } else if (role === 'teacher') {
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

export async function findAccessibleFilterOptions({ userId, role }) {
  if (role === 'student') {
    return { batches: [], students: [] };
  }
  const batchParams = [];
  let batchWhere = '';
  if (role === 'teacher') {
    batchParams.push(userId);
    batchWhere = `WHERE EXISTS (
      SELECT 1 FROM batch_members tm
      WHERE tm.batch_id = b.id AND tm.user_id = $1 AND tm.member_role = 'teacher'
    )`;
  }
  const { rows: batches } = await pool.query(
    `SELECT b.id, b.name, b.level
     FROM batches b
     ${batchWhere}
     ORDER BY b.name ASC`,
    batchParams
  );

  const studentParams = [];
  let studentWhere = `WHERE u.role = 'student'`;
  if (role === 'teacher') {
    studentParams.push(userId);
    studentWhere += ` AND EXISTS (
      SELECT 1 FROM batch_members sm
      INNER JOIN batch_members tm ON tm.batch_id = sm.batch_id
      WHERE sm.user_id = u.id AND sm.member_role = 'student'
        AND tm.user_id = $1 AND tm.member_role = 'teacher'
    )`;
  }
  const { rows: students } = await pool.query(
    `SELECT DISTINCT u.id, u.name, u.email
     FROM users u
     ${studentWhere}
     ORDER BY u.name ASC`,
    studentParams
  );

  return { batches, students };
}

export async function findAttemptsHistory({ userId, role, batchId, studentId, mode, monthStart, monthEnd, search }) {
  const params = [];
  const conditions = [];

  if (role === 'student') {
    params.push(userId);
    conditions.push(`a.user_id = $${params.length}`);
  } else if (role === 'teacher') {
    params.push(userId);
    conditions.push(`(
      EXISTS (
        SELECT 1 FROM exam_sessions es2
        INNER JOIN batch_members tm ON tm.batch_id = es2.batch_id
        WHERE es2.id = a.session_id AND tm.user_id = $${params.length} AND tm.member_role = 'teacher'
      )
      OR EXISTS (
        SELECT 1 FROM batch_members sm
        INNER JOIN batch_members tm ON tm.batch_id = sm.batch_id
        WHERE sm.user_id = a.user_id AND sm.member_role = 'student'
          AND tm.user_id = $${params.length} AND tm.member_role = 'teacher'
      )
    )`);
  }

  if (batchId && role !== 'student') {
    params.push(batchId);
    conditions.push(`(
      es.batch_id = $${params.length}
      OR (a.session_id IS NULL AND EXISTS (
        SELECT 1 FROM batch_members sm
        WHERE sm.user_id = a.user_id AND sm.member_role = 'student' AND sm.batch_id = $${params.length}
      ))
    )`);
  }

  if (studentId && role !== 'student') {
    params.push(studentId);
    conditions.push(`a.user_id = $${params.length}`);
  }

  if (mode && mode !== 'all') {
    params.push(mode);
    conditions.push(`a.mode = $${params.length}`);
  }

  if (monthStart && monthEnd) {
    params.push(monthStart, monthEnd);
    conditions.push(`COALESCE(a.submitted_at, a.started_at) >= $${params.length - 1} AND COALESCE(a.submitted_at, a.started_at) < $${params.length}`);
  }

  if (search) {
    const pattern = toSqlLikePattern(search);
    if (pattern) {
      params.push(pattern);
      conditions.push(`(
        normalize_german_search(u.name) LIKE $${params.length} ESCAPE '\\'
        OR normalize_german_search(u.email) LIKE $${params.length} ESCAPE '\\'
        OR normalize_german_search(COALESCE(tp.name, a.paper_id, '')) LIKE $${params.length} ESCAPE '\\'
      )`);
    }
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const { rows } = await pool.query(
    `SELECT
       a.id,
       a.user_id,
       u.name AS student_name,
       u.email AS student_email,
       a.paper_id,
       COALESCE(tp.name, a.paper_id) AS paper_name,
       tp.level AS paper_level,
       a.session_id,
       COALESCE(b.name, sb.batch_names) AS batch_name,
       a.mode,
       a.status,
       COALESCE(a.objective_score, 0) AS objective_score,
       COALESCE(a.objective_max, 0) AS objective_max,
       a.writing_score,
       COALESCE(a.writing_max, 0) AS writing_max,
       a.responses_json,
       (COALESCE(a.objective_score, 0) + COALESCE(a.writing_score, 0)) AS total_score,
       (COALESCE(a.objective_max, 0) + CASE WHEN a.writing_score IS NOT NULL THEN COALESCE(a.writing_max, 0) ELSE 0 END) AS total_max,
       COALESCE(a.warning_count, 0) AS warning_count,
       a.started_at,
       a.submitted_at,
       a.graded_at
     FROM attempts a
     INNER JOIN users u ON u.id = a.user_id
     LEFT JOIN test_papers tp ON tp.id = a.paper_id
     LEFT JOIN exam_sessions es ON es.id = a.session_id
     LEFT JOIN batches b ON b.id = es.batch_id
     LEFT JOIN LATERAL (
       SELECT STRING_AGG(b2.name, ', ' ORDER BY b2.name) AS batch_names
       FROM batch_members sm2
       INNER JOIN batches b2 ON b2.id = sm2.batch_id
       WHERE sm2.user_id = a.user_id AND sm2.member_role = 'student'
     ) sb ON TRUE
     ${whereSql}
     ORDER BY COALESCE(a.submitted_at, a.started_at) DESC
     LIMIT 300`,
    params
  );

  return rows;
}

export async function findMonthlySessionsReport({ userId, role, batchId, monthStart, monthEnd }) {
  if (role === 'student') return [];
  const params = [monthStart, monthEnd];
  const conditions = [
    `es.status <> 'cancelled'`,
    `es.is_active = TRUE`,
    `es.start_time >= $1`,
    `es.start_time < $2`,
  ];

  if (role === 'teacher') {
    params.push(userId);
    conditions.push(`EXISTS (
      SELECT 1 FROM batch_members tm
      WHERE tm.batch_id = es.batch_id AND tm.user_id = $${params.length} AND tm.member_role = 'teacher'
    )`);
  }
  if (batchId) {
    params.push(batchId);
    conditions.push(`es.batch_id = $${params.length}`);
  }

  const { rows } = await pool.query(
    `SELECT
       es.id AS session_id,
       COALESCE(NULLIF(es.title, ''), tp.name, es.paper_id) AS title,
       es.paper_id,
       COALESCE(tp.name, es.paper_id) AS paper_name,
       tp.level AS paper_level,
       b.id AS batch_id,
       b.name AS batch_name,
       es.start_time,
       es.end_time,
       es.duration_minutes,
       (
         SELECT COUNT(*)::int FROM batch_members sm
         WHERE sm.batch_id = es.batch_id AND sm.member_role = 'student'
       ) AS total_students,
       (
         SELECT COUNT(DISTINCT a.user_id)::int FROM attempts a
         WHERE a.session_id = es.id
       ) AS attended_count,
       (
         SELECT ROUND(AVG(
           CASE WHEN (COALESCE(a.objective_max, 0) + CASE WHEN a.writing_score IS NOT NULL THEN COALESCE(a.writing_max, 0) ELSE 0 END) > 0
             THEN ((COALESCE(a.objective_score, 0) + COALESCE(a.writing_score, 0)) * 100.0) /
                  (COALESCE(a.objective_max, 0) + CASE WHEN a.writing_score IS NOT NULL THEN COALESCE(a.writing_max, 0) ELSE 0 END)
             ELSE NULL END
         ), 1)
         FROM attempts a
         WHERE a.session_id = es.id
       ) AS avg_pct,
       top_att.student_name AS top_student_name,
       top_att.total_score AS top_score,
       top_att.total_max AS top_max,
       top_att.pct AS top_pct
     FROM exam_sessions es
     INNER JOIN batches b ON b.id = es.batch_id
     LEFT JOIN test_papers tp ON tp.id = es.paper_id
     LEFT JOIN LATERAL (
       SELECT
         u.name AS student_name,
         (COALESCE(a.objective_score, 0) + COALESCE(a.writing_score, 0)) AS total_score,
         (COALESCE(a.objective_max, 0) + CASE WHEN a.writing_score IS NOT NULL THEN COALESCE(a.writing_max, 0) ELSE 0 END) AS total_max,
         CASE WHEN (COALESCE(a.objective_max, 0) + CASE WHEN a.writing_score IS NOT NULL THEN COALESCE(a.writing_max, 0) ELSE 0 END) > 0
           THEN ROUND(((COALESCE(a.objective_score, 0) + COALESCE(a.writing_score, 0)) * 100.0) /
                (COALESCE(a.objective_max, 0) + CASE WHEN a.writing_score IS NOT NULL THEN COALESCE(a.writing_max, 0) ELSE 0 END), 1)
           ELSE 0 END AS pct
       FROM attempts a
       INNER JOIN users u ON u.id = a.user_id
       WHERE a.session_id = es.id
       ORDER BY pct DESC, total_score DESC, a.submitted_at ASC NULLS LAST
       LIMIT 1
     ) top_att ON TRUE
     WHERE ${conditions.join(' AND ')}
     ORDER BY es.start_time DESC`,
    params
  );

  return rows;
}

export async function findBatchAnalysis({ userId, role, batchId, monthStart, monthEnd }) {
  if (role === 'student') return [];
  const params = [monthStart, monthEnd];
  const conditions = [];

  if (role === 'teacher') {
    params.push(userId);
    conditions.push(`EXISTS (
      SELECT 1 FROM batch_members tm
      WHERE tm.batch_id = b.id AND tm.user_id = $${params.length} AND tm.member_role = 'teacher'
    )`);
  }
  if (batchId) {
    params.push(batchId);
    conditions.push(`b.id = $${params.length}`);
  }
  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const { rows } = await pool.query(
    `SELECT
       b.id AS batch_id,
       b.name AS batch_name,
       b.level,
       (
         SELECT COUNT(*)::int FROM batch_members sm
         WHERE sm.batch_id = b.id AND sm.member_role = 'student'
       ) AS total_students,
       COUNT(DISTINCT CASE WHEN a.mode = 'exam' THEN a.user_id END)::int AS attended_students,
       COUNT(CASE WHEN a.mode = 'exam' THEN 1 END)::int AS exam_attempts,
       COUNT(CASE WHEN a.mode = 'practice' THEN 1 END)::int AS practice_attempts,
       ROUND(AVG(
         CASE WHEN (COALESCE(a.objective_max, 0) + CASE WHEN a.writing_score IS NOT NULL THEN COALESCE(a.writing_max, 0) ELSE 0 END) > 0
           THEN ((COALESCE(a.objective_score, 0) + COALESCE(a.writing_score, 0)) * 100.0) /
                (COALESCE(a.objective_max, 0) + CASE WHEN a.writing_score IS NOT NULL THEN COALESCE(a.writing_max, 0) ELSE 0 END)
           ELSE NULL END
       ), 1) AS avg_pct,
       top_b.student_name AS top_student_name,
       top_b.total_score AS top_score,
       top_b.total_max AS top_max,
       top_b.pct AS top_pct
     FROM batches b
     LEFT JOIN batch_members sm_all ON sm_all.batch_id = b.id AND sm_all.member_role = 'student'
     LEFT JOIN attempts a ON a.user_id = sm_all.user_id
       AND COALESCE(a.submitted_at, a.started_at) >= $1
       AND COALESCE(a.submitted_at, a.started_at) < $2
       AND (a.session_id IS NULL OR EXISTS (SELECT 1 FROM exam_sessions es3 WHERE es3.id = a.session_id AND es3.batch_id = b.id))
     LEFT JOIN LATERAL (
       SELECT
         u.name AS student_name,
         (COALESCE(a2.objective_score, 0) + COALESCE(a2.writing_score, 0)) AS total_score,
         (COALESCE(a2.objective_max, 0) + CASE WHEN a2.writing_score IS NOT NULL THEN COALESCE(a2.writing_max, 0) ELSE 0 END) AS total_max,
         CASE WHEN (COALESCE(a2.objective_max, 0) + CASE WHEN a2.writing_score IS NOT NULL THEN COALESCE(a2.writing_max, 0) ELSE 0 END) > 0
           THEN ROUND(((COALESCE(a2.objective_score, 0) + COALESCE(a2.writing_score, 0)) * 100.0) /
                (COALESCE(a2.objective_max, 0) + CASE WHEN a2.writing_score IS NOT NULL THEN COALESCE(a2.writing_max, 0) ELSE 0 END), 1)
           ELSE 0 END AS pct
       FROM attempts a2
       INNER JOIN users u ON u.id = a2.user_id
       INNER JOIN batch_members sm2 ON sm2.user_id = a2.user_id AND sm2.batch_id = b.id AND sm2.member_role = 'student'
       WHERE COALESCE(a2.submitted_at, a2.started_at) >= $1
         AND COALESCE(a2.submitted_at, a2.started_at) < $2
       ORDER BY pct DESC, total_score DESC
       LIMIT 1
     ) top_b ON TRUE
     ${whereSql}
     GROUP BY b.id, b.name, b.level, top_b.student_name, top_b.total_score, top_b.total_max, top_b.pct
     ORDER BY b.name ASC`,
    params
  );

  return rows;
}

export async function findStudentAnalysis({ userId, role, batchId, studentId, monthStart, monthEnd }) {
  const params = [monthStart, monthEnd];
  const conditions = [`u.role = 'student'`];

  if (role === 'student') {
    params.push(userId);
    conditions.push(`u.id = $${params.length}`);
  } else if (role === 'teacher') {
    params.push(userId);
    conditions.push(`EXISTS (
      SELECT 1 FROM batch_members sm
      INNER JOIN batch_members tm ON tm.batch_id = sm.batch_id
      WHERE sm.user_id = u.id AND sm.member_role = 'student'
        AND tm.user_id = $${params.length} AND tm.member_role = 'teacher'
    )`);
  }

  if (batchId && role !== 'student') {
    params.push(batchId);
    conditions.push(`EXISTS (
      SELECT 1 FROM batch_members sm
      WHERE sm.user_id = u.id AND sm.member_role = 'student' AND sm.batch_id = $${params.length}
    )`);
  }

  if (studentId && role !== 'student') {
    params.push(studentId);
    conditions.push(`u.id = $${params.length}`);
  }

  const { rows } = await pool.query(
    `SELECT
       u.id AS student_id,
       u.name AS student_name,
       u.email AS student_email,
       (
         SELECT STRING_AGG(b.name, ', ' ORDER BY b.name)
         FROM batch_members sm
         INNER JOIN batches b ON b.id = sm.batch_id
         WHERE sm.user_id = u.id AND sm.member_role = 'student'
       ) AS batch_names,
       COUNT(CASE WHEN a.mode = 'exam' THEN 1 END)::int AS exams_attended,
       COUNT(CASE WHEN a.mode = 'practice' THEN 1 END)::int AS practice_attempts,
       ROUND(AVG(
         CASE WHEN (COALESCE(a.objective_max, 0) + CASE WHEN a.writing_score IS NOT NULL THEN COALESCE(a.writing_max, 0) ELSE 0 END) > 0
           THEN ((COALESCE(a.objective_score, 0) + COALESCE(a.writing_score, 0)) * 100.0) /
                (COALESCE(a.objective_max, 0) + CASE WHEN a.writing_score IS NOT NULL THEN COALESCE(a.writing_max, 0) ELSE 0 END)
           ELSE NULL END
       ), 1) AS avg_pct,
       MAX(
         CASE WHEN (COALESCE(a.objective_max, 0) + CASE WHEN a.writing_score IS NOT NULL THEN COALESCE(a.writing_max, 0) ELSE 0 END) > 0
           THEN ROUND(((COALESCE(a.objective_score, 0) + COALESCE(a.writing_score, 0)) * 100.0) /
                (COALESCE(a.objective_max, 0) + CASE WHEN a.writing_score IS NOT NULL THEN COALESCE(a.writing_max, 0) ELSE 0 END), 1)
           ELSE NULL END
       ) AS highest_pct,
       COALESCE(SUM(a.warning_count), 0)::int AS total_warnings,
       MAX(COALESCE(a.submitted_at, a.started_at)) AS last_attempt_at
     FROM users u
     LEFT JOIN attempts a ON a.user_id = u.id
       AND COALESCE(a.submitted_at, a.started_at) >= $1
       AND COALESCE(a.submitted_at, a.started_at) < $2
     WHERE ${conditions.join(' AND ')}
     GROUP BY u.id, u.name, u.email
     ORDER BY avg_pct DESC NULLS LAST, exams_attended DESC, u.name ASC`,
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

export async function findRevisionByAttemptId(attemptId, client = pool) {
  const { rows } = await client.query(
    `SELECT id, attempt_id, user_id, revised_responses_json, revealed_questions_json,
            revised_score, revised_max, created_at, updated_at
     FROM attempt_revisions
     WHERE attempt_id = $1`,
    [attemptId]
  );
  return rows[0] || null;
}

export async function upsertRevisionRecord({
  attemptId,
  userId,
  revisedResponsesJson,
  revealedQuestionsJson,
  revisedScore,
  revisedMax,
}, client = pool) {
  const { rows } = await client.query(
    `INSERT INTO attempt_revisions (
       attempt_id, user_id, revised_responses_json, revealed_questions_json, revised_score, revised_max
     )
     VALUES ($1, $2, $3::jsonb, $4::jsonb, $5, $6)
     ON CONFLICT (attempt_id) DO UPDATE
       SET revised_responses_json = EXCLUDED.revised_responses_json,
           revealed_questions_json = EXCLUDED.revealed_questions_json,
           revised_score = EXCLUDED.revised_score,
           revised_max = EXCLUDED.revised_max,
           updated_at = NOW()
     RETURNING id, attempt_id, user_id, revised_responses_json, revealed_questions_json,
               revised_score, revised_max, created_at, updated_at`,
    [
      attemptId,
      userId,
      JSON.stringify(revisedResponsesJson || {}),
      JSON.stringify(revealedQuestionsJson || {}),
      Number(revisedScore ?? 0),
      Number(revisedMax ?? 0),
    ]
  );
  return rows[0];
}

export async function findStudentExamTrend({ userId, role, studentId }) {
  const targetId = role === 'student' ? userId : studentId || userId;
  const params = [targetId];
  const conditions = [
    `a.user_id = $1`,
    `a.mode = 'exam'`,
    `a.status <> 'in_progress'`,
  ];

  if (role === 'teacher') {
    params.push(userId);
    conditions.push(`(
      EXISTS (
        SELECT 1 FROM exam_sessions es2
        INNER JOIN batch_members tm ON tm.batch_id = es2.batch_id
        WHERE es2.id = a.session_id AND tm.user_id = $${params.length} AND tm.member_role = 'teacher'
      )
      OR EXISTS (
        SELECT 1 FROM batch_members sm
        INNER JOIN batch_members tm ON tm.batch_id = sm.batch_id
        WHERE sm.user_id = a.user_id AND sm.member_role = 'student'
          AND tm.user_id = $${params.length} AND tm.member_role = 'teacher'
      )
    )`);
  }

  const { rows } = await pool.query(
    `SELECT
       a.id,
       a.paper_id AS test_id,
       COALESCE(tp.name, a.paper_id) AS test_name,
       a.session_id,
       a.status,
       a.objective_score,
       a.objective_max,
       a.writing_score,
       a.writing_max,
       a.responses_json,
       COALESCE(es.start_time, a.submitted_at, a.started_at) AS sat_at,
       a.submitted_at,
       a.started_at
     FROM attempts a
     LEFT JOIN test_papers tp ON tp.id = a.paper_id
     LEFT JOIN exam_sessions es ON es.id = a.session_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY COALESCE(es.start_time, a.submitted_at, a.started_at) ASC, a.id ASC`,
    params
  );

  return rows;
}

export async function gradeAttemptSpeaking({
  attemptId,
  speakingScore,
  speakingMax,
  speakingFeedback,
  gradedBy,
}) {
  const speakingPayload = {
    score: Number(speakingScore),
    maxScore: Number(speakingMax),
    feedback: speakingFeedback || '',
    gradedBy,
    gradedAt: new Date().toISOString(),
  };
  const { rows } = await pool.query(
    `UPDATE attempts
     SET
       responses_json = jsonb_set(
         COALESCE(responses_json, '{}'::jsonb),
         '{speaking}',
         COALESCE(responses_json->'speaking', '{}'::jsonb) || $2::jsonb,
         true
       ),
       graded_by = $3,
       graded_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [attemptId, JSON.stringify(speakingPayload), gradedBy]
  );
  return rows[0] || null;
}

export async function findPaperById(paperId) {
  const { rows } = await pool.query(
    'SELECT id, name, level, status FROM test_papers WHERE id = $1',
    [paperId]
  );
  return rows[0] || null;
}
