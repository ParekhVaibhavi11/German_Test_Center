import test from 'node:test';
import assert from 'node:assert/strict';
import {
  escapeSqlLike,
  matchesAnyGermanSearch,
  matchesGermanSearch,
  normalizeGermanSearch,
  toSqlLikePattern,
} from '../../src/core/utils/searchNormalize.js';

test('normalizeGermanSearch handles German transliterations, case, Unicode, and spaces', () => {
  assert.equal(normalizeGermanSearch('Müller'), 'mueller');
  assert.equal(normalizeGermanSearch('MUELLER'), 'mueller');
  assert.equal(normalizeGermanSearch('Straße'), 'strasse');
  assert.equal(normalizeGermanSearch('STRASSE'), 'strasse');
  assert.equal(normalizeGermanSearch('München'), 'muenchen');
  assert.equal(normalizeGermanSearch('Köln'), 'koeln');
  assert.equal(normalizeGermanSearch('  German   A1  '), 'germana1');
  assert.equal(normalizeGermanSearch('A1-Unit 1'), 'a1unit1');
  assert.equal(normalizeGermanSearch('Mu\u0308ller'), 'mueller');
});

test('matchesGermanSearch matches all required German examples', () => {
  assert.equal(matchesGermanSearch('Müller', 'müller'), true);
  assert.equal(matchesGermanSearch('Müller', 'MUELLER'), true);
  assert.equal(matchesGermanSearch('Straße', 'strasse'), true);
  assert.equal(matchesGermanSearch('München', 'Muenchen'), true);
  assert.equal(matchesGermanSearch('Köln', 'koeln'), true);
  assert.equal(matchesGermanSearch('German A1', 'german'), true);
  assert.equal(matchesAnyGermanSearch(['Berlin', 'München'], 'muenchen'), true);
  assert.equal(matchesAnyGermanSearch(['Berlin', 'Hamburg'], 'koeln'), false);
});

test('toSqlLikePattern escapes LIKE wildcards literally', () => {
  assert.equal(escapeSqlLike('100%_test\\'), '100\\%\\_test\\\\');
  assert.equal(toSqlLikePattern('  Straße 50%  '), '%strasse50\\%%');
  assert.equal(toSqlLikePattern('   '), '');
});
