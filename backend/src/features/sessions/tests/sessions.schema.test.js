import test from 'node:test';
import assert from 'node:assert/strict';
import { createSessionSchema, listSessionsQuerySchema } from '../validators/sessions.schema.js';
import { assertValidScheduleStart } from '../services/sessions.service.js';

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

test('createSessionSchema accepts partial moduleDurations and rejects invalid keys or values', () => {
  assert.equal(
    createSessionSchema.safeParse({
      batchId: 1,
      paperId: 'a1-mock-1',
      startTime: '2026-12-25T10:00:00.000Z',
      durationMinutes: 30,
      moduleDurations: { listening: 15, reading: 15 },
    }).success,
    true
  );
  assert.equal(
    createSessionSchema.safeParse({
      batchId: 1,
      paperId: 'a1-mock-1',
      startTime: '2026-12-25T10:00:00.000Z',
      durationMinutes: 30,
      moduleDurations: {},
    }).success,
    true
  );
  assert.equal(
    createSessionSchema.safeParse({
      batchId: 1,
      paperId: 'a1-mock-1',
      startTime: '2026-12-25T10:00:00.000Z',
      durationMinutes: 30,
      moduleDurations: { speaking: 15 },
    }).success,
    false
  );
  assert.equal(
    createSessionSchema.safeParse({
      batchId: 1,
      paperId: 'a1-mock-1',
      startTime: '2026-12-25T10:00:00.000Z',
      durationMinutes: 30,
      moduleDurations: { listening: 0 },
    }).success,
    false
  );
});

test('assertValidScheduleStart allows immediate scheduling without 5-minute buffer and rejects past times', () => {
  assert.doesNotThrow(() => assertValidScheduleStart(new Date()));
  assert.doesNotThrow(() => assertValidScheduleStart(new Date(Date.now() - 30 * 1000)));
  assert.throws(() => assertValidScheduleStart(new Date(Date.now() - 2 * 60 * 1000)), {
    message: 'Start time cannot be in the past',
  });
});
