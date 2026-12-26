import {
  fetchSessionBatches,
  fetchBatchSessions,
  fetchSessionParticipants,
  fetchParticipantResult,
  fetchStudentSessions,
} from '../../../shared/api/sessions.api.js';
import { fetchMyAttempts, fetchAttemptDetail } from '../../../shared/api/attempts.api.js';

export const normalizeSession = (session, batchName = '') => ({
  ...session,
  test_id: session.paper_id,
  test_name: session.paper_name || session.title || session.paper_id,
  batch_name: session.batch_name || batchName,
  starts_at: session.start_time,
  total_students: session.participant_count ?? '—',
  completed: session.completed_count ?? '—',
  pending: session.pending_count ?? '—',
  own_status: ['graded', 'pending_review', 'submitted'].includes(session.attempt_status)
    ? 'submitted'
    : session.attempt_status || 'absent',
});

export async function loadResultBatches() {
  const data = await fetchSessionBatches();
  return (data.batches || []).map((batch) => ({
    ...batch,
    is_active: batch.is_active !== false && batch.status !== 'inactive',
    exams: batch.exam_count ?? '—',
    students: batch.student_count ?? '—',
    pending: '—',
    latest_exam_at: batch.latest_exam_at || null,
  }));
}

export async function loadResultSessions(batch) {
  const data = await fetchBatchSessions(batch.id);
  return (data.sessions || []).map((session) => normalizeSession(session, batch.name));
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

export async function loadResultDetail(session, student) {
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
  if (!attempt) throw new Error('No attempt is recorded for this exam.');
  const data = await fetchAttemptDetail(attempt.id);
  return data.attempt;
}
