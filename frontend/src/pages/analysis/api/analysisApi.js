import { apiClient } from '../../../shared/api/apiClient.js';

export function fetchExamTrend(studentId) {
  const params = studentId ? { studentId } : undefined;
  return apiClient.get('/attempts/exam-trend', { params });
}
