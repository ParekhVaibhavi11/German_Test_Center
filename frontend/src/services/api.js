import {
  clearRequestBuffer,
  getBufferedGet,
  runWithInFlightDedupe,
  setBufferedGet,
} from './requestBuffer.js';

const API_BASE = '/api';

export function getAuthToken() {
  return localStorage.getItem('bff_token');
}

export function setAuthToken(token) {
  clearRequestBuffer();
  if (token) {
    localStorage.setItem('bff_token', token);
  } else {
    localStorage.removeItem('bff_token');
  }
}

export async function apiRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();

  if (method !== 'GET') {
    clearRequestBuffer();
  } else if (!options.skipBuffer) {
    const cached = getBufferedGet(path);
    if (cached !== null) {
      return cached;
    }
  }

  const execute = async () => {
    const token = getAuthToken();
    const headers = {
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    };

    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || 'Request failed');
      err.status = res.status;
      err.data = data;
      throw err;
    }
    if (method === 'GET' && !options.skipBuffer) {
      setBufferedGet(path, data);
    }
    return data;
  };

  if (method === 'GET' && !options.skipBuffer) {
    return runWithInFlightDedupe(path, execute);
  }
  return execute();
}
