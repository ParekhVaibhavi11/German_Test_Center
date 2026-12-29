import { test, after, mock } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import jwt from 'jsonwebtoken';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'approval-route-test';
const { default: app } = await import('../../src/app.js');
const { pool } = await import('../../src/core/config/db.js');
let role = 'student';
let status = 'pending';
mock.method(pool, 'query', async (sql) => {
  if (sql.includes('FROM users WHERE')) return { rows: [{ id: 1, role, status }] };
  throw new Error('Unapproved request reached a feature query');
});
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
after(async () => {
  await new Promise(resolve => server.close(resolve));
  mock.restoreAll();
});
const headers = { authorization: 'Bearer ' + jwt.sign({ id: 1 }, process.env.JWT_SECRET) };
for (const prefix of ['/api', '/api/v1']) {
  test(prefix + ' checks current approval for every portal role and route group', async () => {
    for (role of ['student', 'teacher', 'admin']) {
      for (status of ['pending', 'rejected', 'suspended']) {
        for (const path of ['/admin/users', '/teacher/batches', '/student/courses', '/library/categories', '/notifications', '/sessions/student/assigned', '/attempts/my']) {
          const res = await fetch(`http://127.0.0.1:${server.address().port}${prefix}${path}`, { headers });
          assert.equal(res.status, 403, `${role}/${status}/${path}`);
          assert.equal((await res.json()).error, 'Account pending admin approval');
        }
      }
    }
    // The same token immediately reflects database approval and later revocation.
    role = 'student';
    status = 'approved';
    let res = await fetch(`http://127.0.0.1:${server.address().port}${prefix}/admin/users`, { headers });
    assert.equal(res.status, 403);
    assert.equal((await res.json()).error, 'Insufficient permissions');
    status = 'pending';
    res = await fetch(`http://127.0.0.1:${server.address().port}${prefix}/admin/users`, { headers });
    assert.equal((await res.json()).error, 'Account pending admin approval');
  });
}
