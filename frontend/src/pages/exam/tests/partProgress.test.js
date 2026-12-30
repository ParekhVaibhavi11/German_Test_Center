import test from 'node:test';
import assert from 'node:assert/strict';
import { partNumbers, questionRange, hasResponse } from '../utils/partProgress.js';

test('part navigation counts nested answers once and skips examples and removed questions', () => {
  const ids = partNumbers({
    blocks: [
      { type: 'exampleChoice', q: 0 },
      { type: 'textInput', q: 8 },
      { type: 'sentenceGaps', sentences: [{ segments: [{ q: 2 }, { q: 3 }, { q: 2 }] }] },
      { type: 'matching', leftItems: [{ q: 4 }] },
    ],
  });
  assert.deepEqual(ids, [2, 3, 4, 8]);
  assert.equal(questionRange(ids), '2–4, 8');
  assert.deepEqual(partNumbers({ blocks: [{ type: 'instructionBlock' }] }), []);
});

test('progress and palette agree for blanks, nested responses and zero', () => {
  for (const empty of [undefined, null, '   ', [], {}, [null, ''], { first: ' ' }]) {
    assert.equal(hasResponse(empty), false);
  }
  for (const filled of [0, 'A', ['', 'B'], { first: 'Test' }]) {
    assert.equal(hasResponse(filled), true);
  }
});
