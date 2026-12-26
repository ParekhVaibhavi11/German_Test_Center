import { apiClient } from './apiClient.js';

export function startOrResumeAttempt(payload) {
  return apiClient.post('/attempts/start', payload);
}

export function submitAttemptModule(attemptId, payload) {
  return apiClient.post(`/attempts/${attemptId}/submit-module`, payload);
}

export function fetchMyAttempts() {
  return apiClient.get('/attempts/my');
}

export function fetchAllResults() {
  return apiClient.get('/attempts/all');
}

export function fetchAttemptDetail(attemptId) {
  return apiClient.get(`/attempts/${attemptId}`);
}

export function fetchWritingReviewQueue() {
  return apiClient.get('/attempts/review/queue');
}

export function gradeAttemptWriting(attemptId, payload) {
  return apiClient.patch(`/attempts/${attemptId}/grade-writing`, payload);
}

export function gradeAttemptSpeaking(attemptId, payload) {
  return apiClient.patch(`/attempts/${attemptId}/grade-speaking`, payload);
}

export function recordAttemptWarning(attemptId, reason) {
  return apiClient.post(`/attempts/${attemptId}/warning`, { reason });
}

export function fetchAttemptsHistory(params = {}) {
  const clean = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== 'all') {
      clean[k] = v;
    }
  });
  return apiClient.get('/attempts/history', { params: clean });
}

export function fetchAttemptsAnalysis(params = {}) {
  const clean = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      clean[k] = v;
    }
  });
  return apiClient.get('/attempts/analysis', { params: clean });
}

export function fetchAttemptRevision(attemptId) {
  return apiClient.get(`/attempts/${attemptId}/revision`);
}

export function revealRevisionAnswer(attemptId, payload) {
  return apiClient.post(`/attempts/${attemptId}/revision/reveal`, payload);
}

export function saveAttemptRevision(attemptId, payload) {
  return apiClient.put(`/attempts/${attemptId}/revision`, payload);
}
