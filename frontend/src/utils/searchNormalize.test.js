import test from 'node:test';
import assert from 'node:assert/strict';
import {
  matchesAnyGermanSearch,
  matchesGermanSearch,
  normalizeGermanSearch,
} from './searchNormalize.js';

test('frontend search normalization handles German transliterations, Unicode, and spaces', () => {
  assert.equal(normalizeGermanSearch('Müller'), 'mueller');
  assert.equal(normalizeGermanSearch('Straße'), 'strasse');
  assert.equal(normalizeGermanSearch('  München   A1 '), 'muenchena1');
  assert.equal(normalizeGermanSearch('A1-unit 1'), 'a1unit1');
  assert.equal(normalizeGermanSearch('Ko\u0308ln'), 'koeln');

  assert.equal(matchesGermanSearch('Müller', 'müller'), true);
  assert.equal(matchesGermanSearch('Müller', 'MUELLER'), true);
  assert.equal(matchesGermanSearch('Straße', 'strasse'), true);
  assert.equal(matchesGermanSearch('München', 'Muenchen'), true);
  assert.equal(matchesGermanSearch('Köln', 'koeln'), true);
  assert.equal(matchesGermanSearch('German A1', 'german'), true);
  assert.equal(matchesAnyGermanSearch(['A1', 'Straße 1'], 'STRASSE'), true);
});
