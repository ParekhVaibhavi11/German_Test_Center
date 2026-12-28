import test from 'node:test';
import assert from 'node:assert/strict';
import {
  gradeWritingSchema,
  revealRevisionSchema,
  saveRevisionSchema,
  startAttemptSchema,
  submitModuleSchema,
} from '../src/features/attempts/schemas/attempts.schema.js';

test('startAttemptSchema accepts valid exam and practice payloads', () => {
  assert.equal(
    startAttemptSchema.safeParse({ paperId: 'a1-mock-1', sessionId: 3, mode: 'exam' }).success,
    true
  );
  assert.equal(
    startAttemptSchema.safeParse({ paperId: 'a1-mock-1', mode: 'practice' }).success,
    true
  );
});

test('only exams require a session and practice cannot claim one', () => {
  for (const body of [{}, { mode: 'exam', sessionId: null }, { mode: 'practice', sessionId: 1 }]) {
    assert.equal(startAttemptSchema.safeParse({ paperId: 'sample', ...body }).success, false);
  }
});

test('submitModuleSchema validates module name', () => {
  assert.equal(
    submitModuleSchema.safeParse({ module: 'listening', responses: { q1: 'a' } }).success,
    true
  );
  assert.equal(
    submitModuleSchema.safeParse({ module: 'speaking', responses: {} }).success,
    false
  );
});

test('gradeWritingSchema validates score range', () => {
  assert.equal(
    gradeWritingSchema.safeParse({ writingScore: 18, writingMax: 25, writingFeedback: 'Good work' }).success,
    true
  );
  assert.equal(
    gradeWritingSchema.safeParse({ writingScore: -1 }).success,
    false
  );
});

test('revealRevisionSchema and saveRevisionSchema validate revision payloads', () => {
  assert.equal(
    revealRevisionSchema.safeParse({ module: 'reading', questionId: 'q4' }).success,
    true
  );
  assert.equal(
    revealRevisionSchema.safeParse({ module: 'writing', questionId: 'q4' }).success,
    false
  );
  assert.equal(
    saveRevisionSchema.safeParse({
      module: 'grammar',
      responses: { q1: 'b' },
      revisedScore: 14,
      revisedMax: 15,
    }).success,
    true
  );
});
