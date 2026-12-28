import { request } from '../../../shared/api/client.js';

export function fetchExamTrend(studentId, options = {}) {
  const params = studentId ? { studentId } : undefined;
  return request('/attempts/exam-trend', { ...options, params });
}
