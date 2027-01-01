import { after, test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { get as httpGet } from 'node:http';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import jwt from 'jsonwebtoken';

const root = await mkdtemp(path.join(tmpdir(), 'cbt-routes-'));
await mkdir(path.join(root, 'fixture', 'assets'), { recursive: true });
await writeFile(path.join(root, 'fixture', 'assets', 'sample.png'), 'asset fixture');
await writeFile(path.join(root, 'fixture', 'assets', 'answers.json'), '{}');
process.env.TESTS_ROOT = root;
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'isolated-library-test';
const { default: app } = await import('../../src/app.js');
const { pool } = await import('../../src/core/config/db.js');
const roles = ['admin', 'teacher', 'student'];
mock.method(pool, 'query', async (sql, params) => {
  if (sql.includes('FROM users WHERE')) {
    return { rows: [{ id: params[0], role: roles[params[0]], status: 'approved', course_level: 'A1' }] };
  }
  if (sql.includes('FROM test_categories')) return { rows: [] };
  if (sql.includes('COUNT(*) FILTER') || sql.includes('AS total')) return { rows: [{ all: 0 }] };
  if (sql.includes('FROM exam_sessions') && !sql.includes('FROM test_papers')) return { rows: [] };
  if (sql.includes('FROM test_papers')) {
    if (params?.[0] === 'fixture') return { rows: [{ id: 'fixture', level: 'A1', status: 'published' }] };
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
  const getWithValidators = (route, headers = {}) => new Promise((resolve, reject) => {
    const authorization = 'Bearer ' + jwt.sign({ id: 0 }, process.env.JWT_SECRET);
    httpGet(`http://127.0.0.1:${server.address().port}${prefix}${route}`, {
      headers: { authorization, ...headers },
    }, (res) => {
      res.resume();
      res.on('end', () => resolve(res));
      res.on('error', reject);
    }).on('error', reject);
  });

  test(prefix + ' serves protected JSON afresh and preserves asset revalidation', async () => {
    const original = await getWithValidators('/library/categories');
    assert.equal(original.statusCode, 200);
    assert.equal(original.headers['cache-control'], 'no-store');
    assert.ok(original.headers.etag);
    const fresh = await getWithValidators('/library/categories', { 'If-None-Match': original.headers.etag });
    assert.equal(fresh.statusCode, 200);

    const assetPath = '/library/fixture/assets/assets/sample.png';
    assert.equal((await getWithValidators('/library/fixture/assets/assets/answers.json')).statusCode, 403);
    const asset = await getWithValidators(assetPath);
    assert.equal(asset.statusCode, 200);
    assert.ok(asset.headers.etag);
    assert.ok(asset.headers['last-modified']);
    assert.equal(asset.headers['cache-control'], 'private, max-age=0');
    const cachedAsset = await getWithValidators(assetPath, { 'If-None-Match': asset.headers.etag });
    assert.equal(cachedAsset.statusCode, 304);
  });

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
