import test from 'node:test';
import assert from 'node:assert/strict';
import { createSessionSchema, listSessionsQuerySchema } from '../validators/sessions.schema.js';
import {
  assertSchedulablePaper,
  assertValidScheduleStart,
  buildExamScheduleNotification,
} from '../services/sessions.service.js';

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

test('assertSchedulablePaper allows published non-worksheets and rejects drafts, archived, and worksheets', () => {
  assert.doesNotThrow(() =>
    assertSchedulablePaper({ id: 'a1-full-test-1', status: 'published', category_slug: 'full-test' })
  );
  assert.doesNotThrow(() =>
    assertSchedulablePaper({ id: 'a2-unit-1', status: 'published', category_slug: 'unit-test' })
  );
  assert.throws(() => assertSchedulablePaper(null), { statusCode: 404 });
  assert.throws(
    () => assertSchedulablePaper({ id: 'a1-draft', status: 'draft', category_slug: 'full-test' }),
    { statusCode: 400 }
  );
  assert.throws(
    () => assertSchedulablePaper({ id: 'a1-arch', status: 'archived', category_slug: 'unit-test' }),
    { statusCode: 400 }
  );
  assert.throws(
    () => assertSchedulablePaper({ id: 'a1-ws-1', status: 'published', category_slug: 'worksheet' }),
    { statusCode: 400 }
  );
  assert.throws(
    () => assertSchedulablePaper({ id: 'b1-ws-1', status: 'published', category_slug: 'b1-worksheet' }),
    { statusCode: 400 }
  );
});

test('assertValidScheduleStart allows immediate scheduling without 5-minute buffer and rejects past times', () => {
  assert.doesNotThrow(() => assertValidScheduleStart(new Date()));
  assert.doesNotThrow(() => assertValidScheduleStart(new Date(Date.now() - 30 * 1000)));
  assert.throws(() => assertValidScheduleStart(new Date(Date.now() - 2 * 60 * 1000)), {
    message: 'Start time cannot be in the past',
  });
});

test('buildExamScheduleNotification formats date, IST time, and batch for scheduled, updated, and cancelled events', () => {
  const startDate = new Date('2026-12-31T09:00:00.000Z'); // 14:30 IST (02:30 pm)
  const scheduled = buildExamScheduleNotification({
    event: 'scheduled',
    batchName: 'German A1 Evening Batch',
    title: 'A1 Regular 1',
    startDate,
    durationMinutes: 60,
  });
  assert.match(scheduled.title, /Exam Scheduled: A1 Regular 1 \(German A1 Evening Batch\)/);
  assert.match(scheduled.message, /German A1 Evening Batch/);
  assert.match(scheduled.message, /31 Dec 2026/);
  assert.match(scheduled.message, /02:30\s?pm IST/i);
  assert.equal(scheduled.severity, 'info');

  const updated = buildExamScheduleNotification({
    event: 'updated',
    batchName: 'German A1 Evening Batch',
    title: 'A1 Regular 1',
    startDate,
    durationMinutes: 75,
  });
  assert.match(updated.title, /Exam Updated:/);
  assert.match(updated.message, /Schedule updated/);
  assert.match(updated.message, /75 min/);

  const cancelled = buildExamScheduleNotification({
    event: 'cancelled',
    batchName: 'German A1 Evening Batch',
    title: 'A1 Regular 1',
    startDate,
    durationMinutes: 60,
  });
  assert.match(cancelled.title, /Exam Cancelled:/);
  assert.match(cancelled.message, /cancelled/);
  assert.equal(cancelled.severity, 'warning');
});
