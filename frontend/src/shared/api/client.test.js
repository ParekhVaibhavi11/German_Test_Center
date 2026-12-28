import test, { afterEach, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  getAuthToken,
  mutate,
  request,
  setAuthToken,
} from './client.js';
import { ApiError, getErrorMessage, normalizeApiError } from './errorHandler.js';
import { queryClient } from './queryCache.js';

const origFetch = globalThis.fetch;
const origWindow = globalThis.window;
const origLocalStorage = globalThis.localStorage;

let storageMap;
let dispatchedEvents;

beforeEach(() => {
  storageMap = new Map();
  dispatchedEvents = [];
  queryClient.clear();

  globalThis.localStorage = {
    getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
    setItem: (k, v) => storageMap.set(k, String(v)),
    removeItem: (k) => storageMap.delete(k),
  };

  globalThis.window = {
    dispatchEvent: (ev) => {
      dispatchedEvents.push(ev.type);
      return true;
    },
  };
});

afterEach(() => {
  globalThis.fetch = origFetch;
  globalThis.window = origWindow;
  globalThis.localStorage = origLocalStorage;
});

test('request() attaches Bearer token, API base URL, and query params', async () => {
  setAuthToken('jwt-token-123');
  let capturedUrl = '';
  let capturedAuth = '';

  globalThis.fetch = async (url, init) => {
    capturedUrl = url;
    capturedAuth = new Headers(init.headers).get('Authorization');
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  };

  const data = await request('/sessions/batches', {
    params: { search: 'A1', page: 2, empty: '' },
    skipCache: true,
  });

  assert.equal(capturedUrl, '/api/sessions/batches?search=A1&page=2');
  assert.equal(capturedAuth, 'Bearer jwt-token-123');
  assert.deepEqual(data, { ok: true });
});

test('mutate() sends JSON body and normalizes HTTP errors', async () => {
  let capturedMethod = '';
  let capturedBody = '';

  globalThis.fetch = async (_url, init) => {
    capturedMethod = init.method;
    capturedBody = init.body;
    return new Response(JSON.stringify({ error: 'Invalid score', code: 'BAD_SCORE' }), {
      status: 400,
    });
  };

  await assert.rejects(
    () => mutate('/attempts/5/grade-writing', 'PATCH', { writingScore: 999 }),
    (err) => {
      assert.ok(err instanceof ApiError);
      assert.equal(err.status, 400);
      assert.equal(err.code, 'BAD_SCORE');
      assert.equal(getErrorMessage(err), 'Invalid score');
      return true;
    }
  );
  assert.equal(capturedMethod, 'PATCH');
  assert.equal(capturedBody, JSON.stringify({ writingScore: 999 }));
});

test('request() clears auth token and notifies session expiry on 401 outside /auth/', async () => {
  setAuthToken('expired-jwt');
  globalThis.fetch = async () => new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });

  await assert.rejects(() => request('/admin/users', { skipCache: true }), { status: 401 });
  assert.equal(getAuthToken(), null);
  assert.ok(dispatchedEvents.includes('bff-session-expired'));
});

test('request() does not dispatch session-expired on 401 from /auth/login', async () => {
  globalThis.fetch = async () => new Response(JSON.stringify({ error: 'Invalid credentials' }), { status: 401 });

  await assert.rejects(() => mutate('/auth/login', 'POST', { identifier: 'x', password: 'y' }), {
    status: 401,
  });
  assert.equal(dispatchedEvents.includes('bff-session-expired'), false);
});

test('request() honors caller AbortSignal cancellation', async () => {
  const controller = new AbortController();
  controller.abort();

  await assert.rejects(
    () => request('/library', { signal: controller.signal, skipCache: true }),
    (err) => err instanceof ApiError && err.isAborted === true
  );
});

test('request() aborts with timeout ApiError when timeoutMs elapses', async () => {
  globalThis.fetch = (_url, init) =>
    new Promise((_resolve, reject) => {
      init.signal.addEventListener('abort', () => {
        const abortErr = new Error('Aborted');
        abortErr.name = 'AbortError';
        reject(abortErr);
      });
    });

  await assert.rejects(
    () => request('/library', { timeoutMs: 15, skipCache: true }),
    (err) => err instanceof ApiError && err.isTimeout === true
  );
});

test('normalizeApiError builds consistent ApiError instances', () => {
  const err = normalizeApiError(503, { message: 'Service unavailable' });
  assert.equal(err.status, 503);
  assert.equal(err.message, 'Service unavailable');
});
