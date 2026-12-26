import test from 'node:test';
import assert from 'node:assert/strict';
import { createTapCounter, pickTrick, speaksOnTap } from './companionTricks.js';
import { TAP_TRICKS } from './companionActing.js';

test('every trick can come up, but never the same one twice in a row', () => {
  const names = TAP_TRICKS;
  for (const previous of [undefined, ...names]) {
    const seen = new Set();
    for (let i = 0; i < 100; i += 1) seen.add(pickTrick(previous, { random: () => i / 100 }));
    assert.deepEqual([...seen].sort(), names.filter((name) => name !== previous).sort());
  }
});

test('under an open message he keeps his feet on the floor', () => {
  const floor = ['dance', 'giggle', 'sneeze', 'puffup', 'pillow'];
  for (const previous of [undefined, ...TAP_TRICKS]) {
    const seen = new Set();
    for (let i = 0; i < 100; i += 1)
      seen.add(pickTrick(previous, { grounded: true, random: () => i / 100 }));
    assert.deepEqual([...seen].sort(), floor.filter((name) => name !== previous).sort());
  }
});

test('five quick taps are too many, five slow ones are not, and the count starts again', () => {
  const quick = createTapCounter();
  const taps = Array.from({ length: 10 }, (_, i) => quick(i * 400));
  assert.deepEqual(taps.map((tooMany, i) => tooMany && i + 1).filter(Boolean), [5, 10]);
  const slow = createTapCounter();
  for (let i = 0; i < 20; i += 1) assert.equal(slow(i * 900), false);
});

test('he speaks on the first tap and every fourth tap after it', () => {
  const spoken = Array.from({ length: 10 }, (_, i) => i + 1).filter(speaksOnTap);
  assert.deepEqual(spoken, [1, 5, 9]);
});
