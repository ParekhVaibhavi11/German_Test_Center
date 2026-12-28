import { mutate, request } from '../../../shared/api/client.js';

export function startOrResumeAttempt(payload) {
  return mutate('/attempts/start', 'POST', payload);
}

export function submitAttemptModule(attemptId, payload) {
  return mutate(`/attempts/${attemptId}/submit-module`, 'POST', payload);
}

export function fetchMyAttempts(options = {}) {
  return request('/attempts/my', options);
}

export function fetchAllResults(options = {}) {
  return request('/attempts/all', options);
}

export function fetchAttemptDetail(attemptId, options = {}) {
  return request(`/attempts/${attemptId}`, options);
}

export function fetchWritingReviewQueue(options = {}) {
  return request('/attempts/review/queue', options);
}

export function gradeAttemptWriting(attemptId, payload) {
  return mutate(`/attempts/${attemptId}/grade-writing`, 'PATCH', payload);
}

export function gradeAttemptSpeaking(attemptId, payload) {
  return mutate(`/attempts/${attemptId}/grade-speaking`, 'PATCH', payload);
}

export function recordAttemptWarning(attemptId, reason) {
  return mutate(`/attempts/${attemptId}/warning`, 'POST', { reason });
}

export function fetchAttemptsHistory(params = {}, options = {}) {
  const clean = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== 'all') {
      clean[k] = v;
    }
  });
  return request('/attempts/history', { ...options, params: clean });
}

export function fetchAttemptsAnalysis(params = {}, options = {}) {
  const clean = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== 'all') {
      clean[k] = v;
    }
  });
  return request('/attempts/analysis', { ...options, params: clean });
}

export function fetchAttemptRevision(attemptId, options = {}) {
  return request(`/attempts/${attemptId}/revision`, options);
}

export function revealRevisionAnswer(attemptId, payload) {
  return mutate(`/attempts/${attemptId}/revision/reveal`, 'POST', payload);
}

export function saveAttemptRevision(attemptId, payload) {
  return mutate(`/attempts/${attemptId}/revision`, 'PUT', payload);
}
