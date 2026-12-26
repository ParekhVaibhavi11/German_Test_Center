import { cachedRead, invalidateReads, queryClient } from './queryCache.js';
import {
  clearRequestBuffer,
  getWithRequestBuffer,
  isDynamicApiPath,
} from './requestBuffer.js';

const API_BASE = '/api';

export function getAuthToken() {
  return localStorage.getItem('bff_token');
}

export function setAuthToken(token) {
  queryClient.clear();
  clearRequestBuffer();
  if (token) {
    localStorage.setItem('bff_token', token);
  } else {
    localStorage.removeItem('bff_token');
  }
}

export async function apiRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const dynamic = isDynamicApiPath(path);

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
      ...(dynamic ? { cache: 'no-store' } : {}),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || 'Request failed');
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  };

  if (method === 'GET') {
    return options.skipBuffer
      ? execute()
      : cachedRead(path, () => getWithRequestBuffer(path, execute, { storeResponse: !dynamic }));
  }
  if (method === 'HEAD') return execute();
  clearRequestBuffer();
  try {
    return await execute();
  } finally {
    clearRequestBuffer();
    await invalidateReads(path);
  }
}
