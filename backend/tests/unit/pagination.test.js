import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPaginatedResponse, parseListParams } from '../../src/core/utils/pagination.js';

test('parseListParams normalizes search/q and page/limit/pageSize', () => {
  assert.deepEqual(parseListParams({ search: '  Anna  ', page: '2', limit: '25' }), {
    search: 'Anna',
    page: 2,
    limit: 25,
    offset: 25,
    isPaged: true,
  });

  assert.deepEqual(parseListParams({ q: 'berlin', pageSize: '50' }), {
    search: 'berlin',
    page: 1,
    limit: 50,
    offset: 0,
    isPaged: true,
  });

  assert.equal(parseListParams({}).isPaged, false);
});

test('buildPaginatedResponse returns standard envelope, compatibility key, and clamps page', () => {
  const rows = [{ id: 1 }, { id: 2 }];
  const res = buildPaginatedResponse('users', rows, {
    page: 9,
    limit: 25,
    total: 52,
    extra: { counts: { total: 52 } },
  });

  assert.deepEqual(res.data, rows);
  assert.deepEqual(res.users, rows);
  assert.deepEqual(res.pagination, {
    page: 3,
    limit: 25,
    total: 52,
    totalPages: 3,
  });
  assert.deepEqual(res.counts, { total: 52 });
});
