import {
  fetchSessionBatches,
  fetchBatchSessions,
  fetchSessionParticipants,
  fetchParticipantResult,
  fetchStudentSessions,
} from '../../sessions/api/sessionsApi.js';
import { fetchMyAttempts, fetchAttemptDetail } from '../../exam/api/attemptsApi.js';

export const normalizeSession = (session, batchName = '') => ({
  ...session,
  test_id: session.paper_id,
  test_name: session.paper_name || session.title || session.paper_id,
  batch_name: session.batch_name || batchName,
  starts_at: session.start_time,
  total_students: Number(session.participant_count ?? 0),
  completed: Number(session.completed_count ?? 0),
  pending: Number(session.pending_count ?? 0),
  own_status: ['graded', 'pending_review', 'submitted'].includes(session.attempt_status)
    ? 'submitted'
    : session.attempt_status || 'absent',
});

export async function loadResultBatches(params, options) {
  const hasArgs = Boolean(params || options);
  const data = hasArgs
    ? await fetchSessionBatches(params?.search || '', {
        ...(options || {}),
        params: {
          ...(params?.search ? { search: params.search } : {}),
          ...(params?.page ? { page: params.page } : {}),
          ...(params?.limit ? { limit: params.limit } : {}),
        },
      })
    : await fetchSessionBatches();
  const rows = (data.data || data.batches || []).map((batch) => ({
    ...batch,
    is_active: batch.is_active !== false && batch.status !== 'inactive',
    exams: Number(batch.exam_count ?? 0),
    students: Number(batch.student_count ?? 0),
    pending: Number(batch.pending_count ?? 0),
    latest_exam_at: batch.latest_exam_at || null,
  }));
  return data.pagination ? { rows, pagination: data.pagination } : rows;
}

export async function loadResultSessions(batch, params, options) {
  const hasArgs = Boolean(params || options);
  const data = hasArgs
    ? await fetchBatchSessions(
        batch.id,
        { search: params?.search || '' },
        {
          ...(options || {}),
          params: {
            ...(params?.search ? { search: params.search } : {}),
            ...(params?.page ? { page: params.page } : {}),
            ...(params?.limit ? { limit: params.limit } : {}),
          },
        }
      )
    : await fetchBatchSessions(batch.id);
  const rows = (data.data || data.sessions || []).map((session) =>
    normalizeSession(session, batch.name)
  );
  return data.pagination ? { rows, pagination: data.pagination } : rows;
}

export async function loadOwnedResultSessions() {
  const [sessions, results] = await Promise.all([fetchStudentSessions(), fetchMyAttempts()]);
  const attempts = (results.attempts || []).filter((attempt) => attempt.mode === 'exam');
  const seen = new Set();
  const rows = (sessions.sessions || []).map((session) => {
    seen.add(String(session.id));
    return {
      ...normalizeSession(session),
      attempts: attempts.filter((attempt) => String(attempt.session_id) === String(session.id)),
    };
  });
  for (const attempt of attempts) {
    const key = attempt.session_id ? String(attempt.session_id) : `attempt-${attempt.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push({
      id: key,
      test_id: attempt.paper_id,
      test_name: attempt.paper_name || attempt.paper_id,
      batch_name: attempt.batch_name || '—',
      starts_at: attempt.started_at,
      own_status: ['graded', 'pending_review', 'submitted'].includes(attempt.status)
        ? 'submitted'
        : 'in_progress',
      attempts: attempts.filter((row) =>
        attempt.session_id
          ? String(row.session_id) === String(attempt.session_id)
          : row.id === attempt.id
      ),
    });
  }
  return rows;
}

export async function loadRoster(session) {
  const data = await fetchSessionParticipants(session.id);
  return { session: data.session || session, students: data.participants || [] };
}

export function buildUnattemptedResult(session, studentName = '') {
  return {
    id: null,
    attempt_id: null,
    student_name: studentName || session?.student_name || '',
    status: 'absent',
    attempt_status: 'absent',
    mode: 'exam',
    paper_id: session?.test_id || session?.paper_id || null,
    paper_name:
      session?.test_name || session?.paper_name || session?.title || session?.paper_id || '—',
    paper_level: session?.paper_level || session?.batch_level || null,
    batch_name: session?.batch_name || '',
    session_starts_at: session?.starts_at || session?.start_time || null,
    started_at: null,
    submitted_at: null,
    objective_score: null,
    objective_max: null,
    writing_score: null,
    writing_max: null,
    writing_feedback: null,
    responses_json: {},
    warning_count: 0,
  };
}

export async function loadResultDetail(session, student, { studentName = '' } = {}) {
  if (student) {
    const data = await fetchParticipantResult(session.id, student.student_id);
    return {
      ...data.result,
      id: data.result.attempt_id,
      status: data.result.attempt_status,
      mode: 'exam',
      batch_name: data.session?.batch_name || session.batch_name,
    };
  }
  const attempt = session.attempts?.[0];
  if (!attempt) return buildUnattemptedResult(session, studentName);
  const data = await fetchAttemptDetail(attempt.id);
  return data.attempt;
}
