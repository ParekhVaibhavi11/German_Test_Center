import { apiClient } from '../../../lib/apiClient.js';

export function fetchSessionBatches(search = '') {
  return apiClient.get('/sessions/batches', {
    params: search ? { search } : undefined,
  });
}

export function fetchBatchSessions(batchId, { status = 'all', search = '' } = {}) {
  return apiClient.get(`/sessions/batches/${batchId}`, {
    params: {
      ...(status && status !== 'all' ? { status } : {}),
      ...(search ? { search } : {}),
    },
  });
}

export function createExamSession(payload) {
  return apiClient.post('/sessions', payload);
}

export function cancelExamSession(sessionId) {
  return apiClient.patch(`/sessions/${sessionId}/cancel`);
}

export function fetchStudentSessions() {
  return apiClient.get('/sessions/student/assigned');
}

export function fetchLibraryPapers() {
  return apiClient.get('/library');
}

export function fetchSessionParticipants(sessionId) {
  return apiClient.get(`/sessions/${sessionId}/participants`);
}

export function fetchParticipantResult(sessionId, studentId) {
  return apiClient.get(`/sessions/${sessionId}/participants/${studentId}/result`);
}
