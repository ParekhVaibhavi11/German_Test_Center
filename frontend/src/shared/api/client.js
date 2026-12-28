import { ApiError, normalizeApiError } from './errorHandler.js';
import { cachedRead, invalidateReads, queryClient } from './queryCache.js';

const TOKEN_KEY = 'bff_token';
const DEFAULT_TIMEOUT_MS = 15000;
const dynamicApiPath = /^\/(?:auth|admin|teacher|student|sessions|attempts|notifications|library)(?:\/|[?#]|$)/i;
const libraryAssetPath = /^\/library\/[^/]+\/assets\//i;

export const API_BASE = '/api';

export function getAuthToken() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;
  } catch {
    return null;
  }
}

export function setAuthToken(token) {
  queryClient.clear();
  try {
    if (typeof localStorage === 'undefined') return;
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function notifyExpiredSession() {
  setAuthToken(null);
  if (typeof window === 'undefined') return;
  const event = new CustomEvent('bff-session-expired', { cancelable: true });
  if (window.dispatchEvent(event)) {
    window.dispatchEvent(new Event('bff-show-login'));
  }
}

function buildPathWithParams(path, params) {
  if (!params || typeof params !== 'object') return path;
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      qs.set(key, String(value));
    }
  });
  const query = qs.toString();
  if (!query) return path;
  return `${path}${path.includes('?') ? '&' : '?'}${query}`;
}

function isDynamicPath(path) {
  return dynamicApiPath.test(path) && !libraryAssetPath.test(path);
}

export async function apiFetch(url, options = {}) {
  const {
    timeoutMs = DEFAULT_TIMEOUT_MS,
    signal: callerSignal,
    params: _params,
    skipCache: _skipCache,
    skipBuffer: _skipBuffer,
    ...fetchOptions
  } = options;

  const method = (fetchOptions.method || 'GET').toUpperCase();
  const headers = new Headers(fetchOptions.headers || {});
  const isFormData = typeof FormData !== 'undefined' && fetchOptions.body instanceof FormData;

  if (!isFormData && !headers.has('Content-Type') && !['GET', 'HEAD'].includes(method)) {
    headers.set('Content-Type', 'application/json');
  }

  const token = getAuthToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const relativePath = url.startsWith(API_BASE) ? url.slice(API_BASE.length) : url;
  const dynamic = isDynamicPath(relativePath);
  if (dynamic && !headers.has('Cache-Control')) {
    headers.set('Cache-Control', 'no-cache, no-store');
  }

  const controller = new AbortController();
  let timedOut = false;
  const onCallerAbort = () => controller.abort();

  if (callerSignal) {
    if (callerSignal.aborted) {
      throw new ApiError('Request was cancelled.', { isAborted: true });
    }
    callerSignal.addEventListener('abort', onCallerAbort, { once: true });
  }

  const timer =
    timeoutMs > 0
      ? setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, timeoutMs)
      : null;

  try {
    const response = await fetch(url, {
      ...fetchOptions,
      method,
      headers,
      signal: controller.signal,
      ...(dynamic ? { cache: 'no-store' } : {}),
    });

    if (response.status === 401 && !String(relativePath).startsWith('/auth/')) {
      notifyExpiredSession();
    }
    return response;
  } catch (err) {
    if (err?.name === 'AbortError' || controller.signal.aborted) {
      throw new ApiError(
        timedOut ? 'Request timed out. Please try again.' : 'Request was cancelled.',
        { isAborted: !timedOut, isTimeout: timedOut }
      );
    }
    throw err;
  } finally {
    if (timer) clearTimeout(timer);
    if (callerSignal) callerSignal.removeEventListener('abort', onCallerAbort);
  }
}

export async function request(path, options = {}) {
  const fullPath = buildPathWithParams(path, options.params);
  const method = (options.method || 'GET').toUpperCase();

  const execute = async () => {
    const response = await apiFetch(`${API_BASE}${fullPath}`, options);
    const raw = await response.text();
    let data = {};
    if (raw) {
      try {
        data = JSON.parse(raw);
      } catch {
        throw new ApiError(`The server returned an invalid response (${response.status}).`, {
          status: response.status,
        });
      }
    }
    if (!response.ok) {
      throw normalizeApiError(response.status, data, 'Request failed');
    }
    return data;
  };

  if (method === 'GET') {
    return options.skipCache || options.skipBuffer ? execute() : cachedRead(fullPath, execute);
  }
  if (method === 'HEAD') return execute();

  try {
    return await execute();
  } finally {
    await invalidateReads(fullPath);
  }
}

export function mutate(path, method, body, options = {}) {
  return request(path, {
    ...options,
    method,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

export async function upload(path, body, onProgress = () => {}, options = {}) {
  const token = getAuthToken();
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE}${path}`);
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    if (options.timeoutMs) xhr.timeout = options.timeoutMs;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    xhr.upload.onload = () => onProgress(1);
    xhr.ontimeout = () =>
      reject(new ApiError('The upload timed out. Please try again.', { isTimeout: true }));
    xhr.onerror = () =>
      reject(new ApiError('The upload was interrupted. Check your connection and try again.'));
    xhr.onload = async () => {
      if (xhr.status === 401 && !String(path).startsWith('/auth/')) {
        notifyExpiredSession();
      }
      let data = {};
      try {
        data = xhr.responseText ? JSON.parse(xhr.responseText) : {};
      } catch {
        return reject(
          new ApiError(`The server returned an invalid response (${xhr.status}).`, {
            status: xhr.status,
          })
        );
      }
      if (xhr.status < 200 || xhr.status >= 300) {
        return reject(normalizeApiError(xhr.status, data, 'Upload failed'));
      }
      await invalidateReads(path);
      resolve(data);
    };
    xhr.send(body);
  });
}

export const apiRequest = request;
