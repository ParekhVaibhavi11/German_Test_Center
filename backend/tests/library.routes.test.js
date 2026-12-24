import { after, test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import jwt from 'jsonwebtoken';

const root = await mkdtemp(path.join(tmpdir(), 'cbt-routes-'));
process.env.TESTS_ROOT = root;
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'isolated-library-test';
const { default: app } = await import('../src/app.js');
const { pool } = await import('../src/core/config/db.js');
const roles = ['admin', 'teacher', 'student'];
mock.method(pool, 'query', async (sql, params) => {
  if (sql.includes('FROM users WHERE')) {
    return { rows: [{ id: params[0], role: roles[params[0]], course_level: 'A1' }] };
  }
  if (sql.includes('FROM test_categories')) return { rows: [] };
  if (sql.includes('COUNT(*)')) return { rows: [{ all: 0 }] };
  if (sql.includes('FROM exam_sessions')) return { rows: [] };
  if (sql.includes('FROM test_papers')) {
    if (params?.[0] === 'draft') return { rows: [{ id: 'draft', status: 'draft', level: 'A1' }] };
    if (params?.[0] === 'error') throw new Error('fixture failure');
    return { rows: [] };
  }
  throw new Error('Unexpected database call');
});

const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
after(async () => {
  server.close();
  mock.restoreAll();
  await rm(root, { recursive: true, force: true });
});

for (const prefix of ['/api', '/api/v1']) {
  const get = async (route, role) => {
    const headers = {};
    if (role) headers.authorization = 'Bearer ' + jwt.sign({ id: roles.indexOf(role) }, process.env.JWT_SECRET);
    const res = await fetch(`http://127.0.0.1:${server.address().port}${prefix}/library${route}`, { headers });
    return [res.status, await res.json()];
  };

  test(prefix + ' authentication and role-specific lists', async () => {
    assert.deepEqual(await get(''), [401, { error: 'Authentication required' }]);
    for (const role of roles) {
      const scope = role === 'student' ? { allowedLevels: ['A1'] } : {};
      assert.deepEqual(await get('', role), [200, { papers: [], counts: { all: 0 }, ...scope }]);
      assert.deepEqual(await get('/categories', role), [200, { categories: [], ...scope }]);
    }
  });

  test(prefix + ' staff routes enforce role before lookup and retain 404s', async () => {
    for (const [route, error] of [
      ['/missing/details', 'Test paper not found'],
      ['/missing/questions/reading', 'Module questions not found'],
      ['/missing/bundle/writing', 'Module bundle not found'],
    ]) {
      assert.equal((await get(route))[0], 401);
      assert.deepEqual(await get(route, 'student'), [403, { error: 'Insufficient permissions' }]);
      for (const role of ['teacher', 'admin']) assert.deepEqual(await get(route, role), [404, { error }]);
    }
  });

  test(prefix + ' bundle authorization, missing package and details error contract', async () => {
    assert.deepEqual(await get('/draft/bundle', 'student'), [403, { error: 'This test paper is not available for your assigned course' }]);
    assert.deepEqual(await get('/draft/bundle', 'teacher'), [404, { error: 'Test paper bundle not found' }]);
    assert.deepEqual(await get('/error/details', 'admin'), [500, { error: 'Failed to load paper details' }]);
  });
}
