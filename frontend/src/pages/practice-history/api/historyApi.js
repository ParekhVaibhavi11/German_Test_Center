import { fetchAttemptDetail, fetchAttemptsHistory } from '../../exam/api/attemptsApi.js';

export function fetchPracticeHistory(studentId) {
  return fetchAttemptsHistory({
    studentId: studentId || undefined,
    mode: 'practice',
  });
}

export function fetchPracticeAttemptDetail(attemptId) {
  return fetchAttemptDetail(attemptId);
}
