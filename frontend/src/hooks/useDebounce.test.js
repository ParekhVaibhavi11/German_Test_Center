import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SEARCH_DEBOUNCE_MS } from './useDebounce.js';
import { ApiError, isAbortError } from '../shared/api/errorHandler.js';

test('DEFAULT_SEARCH_DEBOUNCE_MS is 500ms', () => {
  assert.equal(DEFAULT_SEARCH_DEBOUNCE_MS, 500);
});

test('isAbortError recognizes ApiError(isAborted) and DOM AbortError', () => {
  assert.equal(isAbortError(new ApiError('Cancelled', { isAborted: true })), true);

  const domAbort = new Error('The operation was aborted');
  domAbort.name = 'AbortError';
  assert.equal(isAbortError(domAbort), true);

  assert.equal(isAbortError(new ApiError('Timed out', { isTimeout: true })), false);
  assert.equal(isAbortError(new Error('Network error')), false);
  assert.equal(isAbortError(null), false);
});
