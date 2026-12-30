import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewMarks, formatMarks, markChange, hasDraftChanges } from '../reviewMarks.js';

const attempt = {
  objective_score: '7.50',
  objective_max: '20',
  responses_json: { reading: { score: 3.5, maxScore: 10 } },
};
const revision = {
  id: 1,
  revised_score: '9.00',
  revised_max: '20',
  revised_responses_json: { reading: { score: 5, maxScore: 10 } },
};

test('selected module and objective total use separate server marks', () => {
  const module = reviewMarks(attempt, { revision }, {}, 'reading');
  const total = reviewMarks(attempt, { revision }, {}, 'objective');
  assert.equal(formatMarks(module.original), '3.5/10');
  assert.equal(formatMarks(module.revised), '5/10');
  assert.equal(markChange(module), '+1.5');
  assert.equal(formatMarks(total.original), '7.5/20');
  assert.equal(formatMarks(total.revised), '9/20');
});

test('an initial draft is not a saved revision and unsaved edits leave marks alone', () => {
  const initial = { revision: { ...revision, id: undefined } };
  assert.equal(reviewMarks(attempt, initial, {}, 'reading').revised, null);
  const saved = { 1: ['a', 'b'] };
  assert.equal(hasDraftChanges({ 1: ['a', 'b'], 2: '' }, saved), false);
  assert.equal(hasDraftChanges({ 1: ['a', 'c'] }, saved), true);
});

test('row fallback preserves partial marks and missing data', () => {
  const rows = [
    { marksObtained: '0.1', maxMarks: 0.5 },
    { marksObtained: 0.2, maxMarks: 1 },
  ];
  const bundle = { grammar: { reviewRows: rows } };
  const scores = reviewMarks(
    attempt,
    { revision, rows: { grammar: [{ marksObtained: 0, maxMarks: 1.5 }] } },
    bundle,
    'grammar'
  );
  assert.equal(formatMarks(scores.original), '0.3/1.5');
  assert.equal(markChange(scores), '-0.3');
  assert.equal(markChange({ ...scores, revised: { earned: 1, possible: 2 } }), null);
  rows[0].marksObtained = null;
  assert.equal(reviewMarks(attempt, {}, bundle, 'grammar').original, null);
});

test('pending and zero Writing marks are distinct and have no revision', () => {
  assert.equal(reviewMarks(attempt, { revision }, {}, 'writing').original, null);
  const graded = reviewMarks(
    { ...attempt, writing_score: '0', writing_max: 15 },
    { revision },
    {},
    'writing'
  );
  assert.equal(formatMarks(graded.original), '0/15');
  assert.equal(graded.revised, null);
});
