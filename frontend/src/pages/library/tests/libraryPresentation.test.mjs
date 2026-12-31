import test from 'node:test';
import assert from 'node:assert/strict';
import {
  audioLabel,
  checksOf,
  pageOfTests,
} from '../utils/libraryPresentation.js';

test('library pages display up to 25 tests without losing or duplicating records', () => {
  for (const count of [0, 1, 24, 25, 26, 50, 51, 76]) {
    const rows = Array.from({ length: count }, (_, id) => ({ id }));
    const all = [];
    const pages = Math.max(1, Math.ceil(count / 25));
    for (let page = 1; page <= pages; page++) {
      const result = pageOfTests(rows, page);
      assert.ok(result.rows.length <= 25);
      assert.equal(result.from, count ? (page - 1) * 25 + 1 : 0);
      assert.equal(result.to, Math.min(page * 25, count));
      all.push(...result.rows);
    }
    assert.deepEqual(all, rows);
    assert.equal(pageOfTests(rows, 999).page, pages);
    assert.equal(pageOfTests(rows, -1).page, 1);
  }
});

test('shrinking a filtered library clamps the last page', () => {
  const rows = Array.from({ length: 51 }, (_, id) => ({ id }));
  assert.equal(pageOfTests(rows, 3).rows.length, 1);
  assert.equal(pageOfTests(rows.slice(0, 50), 3).page, 2);
  assert.equal(pageOfTests([], 3).page, 1);
});

test('validation needs explicit evidence before it is labelled passed', () => {
  for (const validation of [undefined, null, {}, { modules: {} }])
    assert.equal(checksOf(validation).key, 'unchecked');
  assert.equal(checksOf({ passed: false }).key, 'error');
  assert.equal(checksOf({ passed: true, errors: ['Invalid package'] }).key, 'error');
  assert.equal(checksOf({ passed: true, warnings: ['Optional audio missing'] }).key, 'warning');
  assert.equal(checksOf({ passed: true }).key, 'passed');
});

test('audio measurements are separate from unmeasured legacy zeros', () => {
  for (const seconds of [undefined, null, 0, -1, 'unknown'])
    assert.equal(audioLabel(seconds), 'Unavailable');
  assert.equal(audioLabel(0, false), 'Not applicable');
  assert.equal(audioLabel(125), '2:05');
});
