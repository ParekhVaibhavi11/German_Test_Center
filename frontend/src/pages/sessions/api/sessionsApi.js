import { mutate, request } from '../../../shared/api/client.js';

export function fetchSessionBatches(search = '', options = {}) {
  return request('/sessions/batches', {
    ...options,
    params: search ? { search } : undefined,
  });
}

export function fetchBatchSessions(batchId, { status = 'all', search = '' } = {}, options = {}) {
  return request(`/sessions/batches/${batchId}`, {
    ...options,
    params: {
      ...(status && status !== 'all' ? { status } : {}),
      ...(search ? { search } : {}),
    },
  });
}

export function createExamSession(payload) {
  return mutate('/sessions', 'POST', payload);
}

export function updateExamSession(sessionId, payload) {
  return mutate(`/sessions/${sessionId}`, 'PATCH', payload);
}

export function cancelExamSession(sessionId) {
  return mutate(`/sessions/${sessionId}/cancel`, 'PATCH');
}

export function deleteExamSession(sessionId) {
  return mutate(`/sessions/${sessionId}`, 'DELETE');
}

export function fetchStudentSessions(options = {}) {
  return request('/sessions/student/assigned', options);
}

export function fetchLibraryPapers(options = {}) {
  return request('/library', options);
}

export function fetchSessionParticipants(sessionId, options = {}) {
  return request(`/sessions/${sessionId}/participants`, options);
}

export function fetchParticipantResult(sessionId, studentId, options = {}) {
  return request(`/sessions/${sessionId}/participants/${studentId}/result`, options);
}
