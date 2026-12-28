export class ApiError extends Error {
  constructor(message, { status = 0, data = {}, code = null, isAborted = false, isTimeout = false } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
    this.code = code;
    this.isAborted = isAborted;
    this.isTimeout = isTimeout;
  }
}

export function normalizeApiError(status, data = {}, fallbackMessage = 'Request failed') {
  const message = data?.message || data?.error || `${fallbackMessage} (${status})`;
  return new ApiError(message, {
    status,
    data: data || {},
    code: data?.code || null,
  });
}

export function isAbortError(error) {
  return Boolean(error && (error.isAborted || error.name === 'AbortError'));
}

export function getErrorMessage(error, fallback = 'Request failed') {
  if (!error) return fallback;
  if (error.isTimeout) return 'Request timed out. Please try again.';
  if (error.isAborted) return 'Request was cancelled.';
  return error.data?.message || error.data?.error || error.message || fallback;
}
