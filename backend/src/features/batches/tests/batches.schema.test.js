import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assignMemberSchema,
  batchIdParamSchema,
  bulkAssignSchema,
  createBatchSchema,
  createScheduleSchema,
} from '../validators/batches.schema.js';

test('createBatchSchema accepts multi-level batch with branch and capacity', () => {
  const res = createBatchSchema.body.safeParse({
    name: 'Morning Intensive 2026',
    branchId: 1,
    levels: ['a1', 'a2'],
    capacity: 25,
    description: 'Combined A1+A2 batch',
  });
  assert.equal(res.success, true);
  assert.deepEqual(res.data.levels, ['A1', 'A2']);
});

test('createBatchSchema rejects empty levels or missing branchId', () => {
  const res = createBatchSchema.body.safeParse({
    name: 'Invalid Batch',
    levels: [],
  });
  assert.equal(res.success, false);
});

test('createScheduleSchema enforces endTime > startTime', () => {
  const bad = createScheduleSchema.body.safeParse({
    level: 'A1',
    daysOfWeek: ['Mon', 'Wed'],
    startTime: '11:00',
    endTime: '10:00',
  });
  assert.equal(bad.success, false);

  const good = createScheduleSchema.body.safeParse({
    level: 'A1',
    daysOfWeek: ['Mon', 'Wed'],
    startTime: '09:00',
    endTime: '11:00',
  });
  assert.equal(good.success, true);
});

test('assignMemberSchema and bulkAssignSchema validate payloads', () => {
  const single = assignMemberSchema.body.safeParse({
    userId: 12,
    memberRole: 'student',
    levels: ['A1', 'A2'],
  });
  assert.equal(single.success, true);

  const bulk = bulkAssignSchema.body.safeParse({
    memberRole: 'teacher',
    userIds: [4, 5],
    levels: ['B1'],
  });
  assert.equal(bulk.success, true);
});

test('batchIdParamSchema validates positive integer batch id', () => {
  assert.equal(batchIdParamSchema.params.safeParse({ id: '7' }).success, true);
  assert.equal(batchIdParamSchema.params.safeParse({ id: '0' }).success, false);
  assert.equal(batchIdParamSchema.params.safeParse({ id: 'abc' }).success, false);
});
