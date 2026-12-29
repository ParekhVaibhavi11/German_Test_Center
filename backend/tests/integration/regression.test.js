import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { validate } from '../../src/core/middleware/validate.js';
import { BadRequestError } from '../../src/core/errors/AppError.js';
import { env } from '../../src/core/config/env.js';
import {
  batchIdParamSchema,
  listBatchesQuerySchema,
} from '../../src/features/batches/validators/batches.schema.js';

function runMiddleware(middleware, req) {
  return new Promise((resolve) => {
    middleware(req, {}, (err) => resolve(err ?? null));
  });
}

test('validate({ body }) rejects invalid payload with BadRequestError (400)', async () => {
  const schema = z.object({
    score: z.number().min(0).max(25),
    feedback: z.string().min(1),
  });

  const middleware = validate({ body: schema });
  const err = await runMiddleware(middleware, { body: {} });

  assert.ok(err instanceof BadRequestError);
  assert.equal(err.statusCode, 400);
  assert.equal(err.message, 'Validation failed');
  assert.ok(Array.isArray(err.details));
  assert.equal(err.details.length, 2);
});

test('validate({ body }) parses valid payload and assigns req.body', async () => {
  const schema = z.object({
    score: z.coerce.number().min(0).max(25),
    feedback: z.string().trim().min(1),
  });

  const req = { body: { score: '18', feedback: '  Gut gemacht  ' } };
  const err = await runMiddleware(validate({ body: schema }), req);

  assert.equal(err, null);
  assert.deepEqual(req.body, { score: 18, feedback: 'Gut gemacht' });
});

test('validate({ params, query }) validates params and applies query defaults', async () => {
  const req = { params: { id: '42' }, query: {} };
  const err = await runMiddleware(
    validate({ params: batchIdParamSchema.params, query: listBatchesQuerySchema.query }),
    req
  );

  assert.equal(err, null);
  assert.equal(req.params.id, 42);
  assert.equal(req.query.page, 1);
  assert.equal(req.query.limit, 10);
});

test('listBatchesQuerySchema defaults limit to 10 (documents UsersPage picker pagination boundary)', () => {
  const parsed = listBatchesQuerySchema.query.parse({});
  assert.equal(parsed.page, 1);
  assert.equal(parsed.limit, 10);
  assert.equal(parsed.status, 'all');
});

test('PostgreSQL pool configures IELTS-aligned pool size and timeouts', async () => {
  const { pool } = await import('../../src/core/config/db.js');
  assert.equal(pool.options.max, 20);
  assert.equal(pool.options.idleTimeoutMillis, 30000);
  assert.equal(pool.options.connectionTimeoutMillis, 5000);
  assert.equal(pool.options.statement_timeout, 15000);
  assert.equal(pool.options.idle_in_transaction_session_timeout, 30000);
});

test('Health endpoint returns 503 when server is shutting down', async () => {
  const { default: app, lifecycle } = await import('../../src/app.js');
  const prevShuttingDown = lifecycle.isShuttingDown;
  lifecycle.isShuttingDown = true;

  const srv = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  try {
    const port = srv.address().port;
    const res = await fetch(`http://127.0.0.1:${port}/api/health`);
    assert.equal(res.status, 503);
    const body = await res.json();
    assert.equal(body.status, 'error');
    assert.equal(body.db, 'shutting_down');
  } finally {
    lifecycle.isShuttingDown = prevShuttingDown;
    await new Promise((resolve) => srv.close(resolve));
  }
});

test('validate() throws immediately when called positionally or without schema parts', () => {
  const schema = z.object({ id: z.number() });
  assert.throws(() => validate(schema, 'body'), /validate\(\) requires an object/);
  assert.throws(() => validate(), /validate\(\) requires an object/);
});

test('Attempts and sessions routes reject invalid params, queries, and bodies with 400 before DB writes', async () => {
  const { default: app } = await import('../../src/app.js');
  const { pool } = await import('../../src/core/config/db.js');

  let activeRole = 'teacher';
  const nonAuthQueries = [];
  const origQuery = pool.query.bind(pool);
  pool.query = async (sql, params) => {
    const text = String(sql || '');
    if (text.includes('FROM users') && text.includes('WHERE id')) {
      return {
        rows: [
          {
            id: 99,
            name: 'Validation Probe',
            email: 'probe@example.com',
            role: activeRole,
            status: 'approved',
            course_level: 'A1',
            branch_id: 1,
          },
        ],
      };
    }
    nonAuthQueries.push({ text, params });
    throw new Error(`Unexpected DB query reached controller: ${text}`);
  };

  const srv = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  try {
    const base = `http://127.0.0.1:${srv.address().port}/api`;
    const makeToken = (role) => jwt.sign({ id: 99, role }, env.jwtSecret, { expiresIn: '5m' });

    const cases = [
      { role: 'teacher', method: 'PATCH', path: '/attempts/1/grade-writing', body: {} },
      { role: 'teacher', method: 'PATCH', path: '/attempts/not-an-id/grade-writing', body: { writingScore: 10 } },
      { role: 'teacher', method: 'PATCH', path: '/attempts/1/grade-speaking', body: { speakingScore: -5 } },
      { role: 'student', method: 'POST', path: '/attempts/1/warning', body: { reason: 'invalid_reason' } },
      { role: 'student', method: 'GET', path: '/attempts/history?month=bad-month' },
      { role: 'student', method: 'GET', path: '/attempts/analysis?batchId=abc' },
      { role: 'student', method: 'GET', path: '/attempts/exam-trend?studentId=0' },
      { role: 'student', method: 'GET', path: '/attempts/abc' },
      { role: 'student', method: 'GET', path: '/attempts/abc/revision' },
      { role: 'teacher', method: 'POST', path: '/sessions', body: { batchId: 1 } },
      { role: 'teacher', method: 'PATCH', path: '/sessions/1', body: { durationMinutes: 2 } },
      { role: 'teacher', method: 'PATCH', path: '/sessions/abc/cancel' },
      { role: 'teacher', method: 'DELETE', path: '/sessions/abc' },
      { role: 'teacher', method: 'GET', path: '/sessions/batches/abc' },
      { role: 'teacher', method: 'GET', path: '/sessions/batches/1?status=bogus' },
      { role: 'teacher', method: 'GET', path: '/sessions/abc/participants' },
      { role: 'teacher', method: 'GET', path: '/sessions/1/participants/abc/result' },
    ];

    for (const c of cases) {
      activeRole = c.role;
      const res = await fetch(`${base}${c.path}`, {
        method: c.method,
        headers: {
          Authorization: `Bearer ${makeToken(c.role)}`,
          ...(c.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(c.body !== undefined ? { body: JSON.stringify(c.body) } : {}),
      });
      assert.equal(res.status, 400, `Expected 400 for ${c.method} ${c.path}, got ${res.status}`);
      const payload = await res.json();
      assert.equal(payload.error, 'Validation failed', `Unexpected error payload for ${c.method} ${c.path}`);
    }

    assert.equal(nonAuthQueries.length, 0, 'No DB queries should run when validation fails');
  } finally {
    pool.query = origQuery;
    await new Promise((resolve) => srv.close(resolve));
  }
});
