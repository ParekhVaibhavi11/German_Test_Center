import test from 'node:test';
import assert from 'node:assert/strict';
import { createSessionSchema, listSessionsQuerySchema } from '../src/features/sessions/schemas/sessions.schema.js';

test('createSessionSchema accepts valid payload', () => {
  const result = createSessionSchema.safeParse({
    batchId: 1,
    paperId: 'a1-mock-1',
    title: 'Morning Mock',
    startTime: '2026-12-25T10:00:00.000Z',
    durationMinutes: 60,
  });
  assert.equal(result.success, true);
  assert.equal(result.data.batchId, 1);
  assert.equal(result.data.durationMinutes, 60);
});

test('createSessionSchema rejects missing paperId or invalid duration', () => {
  assert.equal(
    createSessionSchema.safeParse({
      batchId: 1,
      paperId: '',
      startTime: '2026-12-25T10:00:00.000Z',
      durationMinutes: 60,
    }).success,
    false
  );
  assert.equal(
    createSessionSchema.safeParse({
      batchId: 1,
      paperId: 'a1-mock-1',
      startTime: '2026-12-25T10:00:00.000Z',
      durationMinutes: 2,
    }).success,
    false
  );
});

test('listSessionsQuerySchema validates allowed statuses', () => {
  assert.equal(listSessionsQuerySchema.safeParse({ status: 'upcoming' }).success, true);
  assert.equal(listSessionsQuerySchema.safeParse({ status: 'invalid' }).success, false);
});
