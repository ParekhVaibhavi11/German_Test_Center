import { fetchAttemptDetail, fetchAttemptsHistory } from '../../../shared/api/attempts.api.js';

export function fetchPracticeHistory(studentId) {
  return fetchAttemptsHistory({
    studentId: studentId || undefined,
    mode: 'practice',
  });
}

export function fetchPracticeAttemptDetail(attemptId) {
  return fetchAttemptDetail(attemptId);
}
