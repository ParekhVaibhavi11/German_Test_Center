import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import pathTools from 'node:path';
import pg from 'pg';
import jwt from 'jsonwebtoken';
import { runMigrations } from '../../db/migrate.js';

// Only use an explicitly supplied disposable server. Never migrate the named database.
const url = process.env.MIGRATION_TEST_URL;
test('scheduled HTTP admission, concurrency and save receipts', { skip: !url }, async t => {
  const admin = new pg.Client({ connectionString: url });
  await admin.connect();
  const name = 'scheduled_' + randomUUID().replaceAll('-', '');
  let created = false;
  let pool, server;
  t.after(async () => {
    if (server) await new Promise(resolve => server.close(resolve));
    await pool?.end();
    if (created) await admin.query('DROP DATABASE ' + name);
    await admin.end();
  });
  await admin.query('CREATE DATABASE ' + name);
  created = true;
  const target = new URL(url);
  target.pathname = '/' + name;
  process.env.DATABASE_URL = target.href;
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = randomUUID();
  const root = await mkdtemp(pathTools.join(os.tmpdir(), 'attempt-snapshot-'));
  process.env.TESTS_ROOT = root;
  t.after(() => rm(root, { recursive: true, force: true }));
  const file = (name, data) => writeFile(pathTools.join(root, 'sample', name), JSON.stringify(data));
  for (const mod of ['writing', 'grammar']) await mkdir(pathTools.join(root, 'sample', mod), { recursive: true });
  await file('config.json', { id: 'sample', sections: ['writing', 'grammar'], answerKeys: ['private'] });
  await file('writing/tasks.json', { tasks: [{ type: 'letter', title: 'Brief' }] });
  await file('grammar/questions.json', { sections: [{ blocks: [
    { type: 'textInput', q: 1, prompt: 'Artikel', acceptedAnswers: ['private'] },
  ] }] });
  await file('grammar/answers.json', { answers: { 1: { acceptedAnswers: ['die'], marks: 0.5 } } });
  ({ pool } = await import('../../src/core/config/db.js'));
  assert.equal((await pool.query('SELECT current_database() AS db')).rows[0].db, name);
  await runMigrations(pool);
  await pool.query(`
    INSERT INTO users (name,email,password_hash,role,status) VALUES
      ('A','a@fixture.invalid','fixture','student','approved'),
      ('B','b@fixture.invalid','fixture','teacher','approved'),
      ('C','c@fixture.invalid','fixture','student','approved');
    INSERT INTO batches (name) VALUES ('Exam');
    INSERT INTO batch_members (batch_id,user_id,member_role) VALUES (1,1,'student');
    INSERT INTO test_papers (id,paper_uid,name,status) VALUES ('sample','sample','Sample','published');
    INSERT INTO question_corrections (test_id,module,question_id,correction_json)
      VALUES ('sample','grammar','1','{"acceptedAnswers":["das"],"marks":0.5}');
    INSERT INTO exam_sessions (batch_id,paper_id,start_time,end_time) VALUES
      (1,'sample',now()-interval '1 hour',now()+interval '1 hour'),
      (1,'sample',now()-interval '2 hours',now()-interval '1 hour'),
      (1,'sample',now()+interval '1 hour',now()+interval '2 hours');
  `);
  const { default: app } = await import('../../src/app.js');
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const post = async (body, id = 1, path = 'start', prefix = '/api', method = 'POST') => {
    const response = await fetch(`http://127.0.0.1:${server.address().port}${prefix}/attempts/${path}`, {
      method,
      headers: {
        'content-type': 'application/json',
        authorization: 'Bearer ' + jwt.sign({ id }, process.env.JWT_SECRET),
      },
      body: JSON.stringify(body),
    });
    return { status: response.status, ...await response.json() };
  };
  const start = { paperId: 'sample', sessionId: 1, mode: 'exam' };
  assert.equal((await post({ paperId: 'sample' })).status, 400);
  assert.equal((await post({ ...start, mode: 'practice' })).status, 400);
  assert.equal((await post(start, 2)).status, 403);
  assert.equal((await post(start, 3)).status, 403);
  assert.equal((await post({ ...start, paperId: 'wrong' })).status, 403);
  for (const sessionId of [2, 3]) assert.equal((await post({ ...start, sessionId })).status, 409);
  await pool.query("UPDATE exam_sessions SET status='cancelled' WHERE id=1");
  assert.equal((await post(start)).status, 409);
  assert.equal((await pool.query('SELECT * FROM attempts')).rowCount, 0);
  await pool.query("UPDATE exam_sessions SET status='scheduled' WHERE id=1");
  const results = await Promise.all([post(start), post(start, 1, 'start', '/api/v1')]);
  assert.deepEqual(results.map(r => r.status).sort(), [200, 201]);
  const id = results[0].attempt.id;
  assert.equal(results[1].attempt.id, id);
  assert.equal((await pool.query('SELECT * FROM attempts')).rowCount, 1);
  await pool.query('DELETE FROM batch_members WHERE user_id=1 AND batch_id=1');
  assert.equal((await post(start)).status, 403);
  await pool.query("INSERT INTO batch_members (batch_id,user_id,member_role) VALUES (1,1,'student')");
  await pool.query('UPDATE exam_sessions SET is_active=false WHERE id=1');
  assert.equal((await post(start)).status, 409);
  await pool.query('UPDATE exam_sessions SET is_active=true WHERE id=1');
  const path = id + '/submit-module';
  const view = await post(undefined, 1, id + '/paper', '/api', 'GET');
  assert.equal(view.status, 200);
  assert.deepEqual(view.grammar.questionIds, ['1']);
  assert.doesNotMatch(JSON.stringify(view), /private|acceptedAnswers|answerKeys|corrections|das/);
  assert.equal((await post(undefined, 3, id + '/paper', '/api', 'GET')).status, 403);
  assert.equal((await post({ module: 'grammar' }, 1, path)).status, 409);
  await pool.query('DELETE FROM question_corrections');
  await file('grammar/answers.json', { answers: { 1: 'der' } });
  const first = { module: 'writing', responses: { letter: 'Hallo' }, isFinal: true };
  assert.equal((await post(first, 3, path)).status, 403);
  assert.equal((await post({ module: 'invalid' }, 1, path)).status, 400);
  assert.equal((await post(first, 1, path)).attempt.status, 'in_progress');
  assert.equal((await post(undefined, 1, id + '/revision', '/api', 'GET')).status, 400);
  assert.equal((await post(start)).attempt.responses_json.writing.answers.letter, 'Hallo');
  const last = { module: 'grammar', responses: { 1: 'das' }, isFinal: false, score: 999, maxScore: 999 };
  const [a, b] = await Promise.all([post(last, 1, path), post(last, 1, path, '/api/v1')]);
  assert.equal(a.attempt.status, 'pending_review');
  assert.equal(Number(a.attempt.objective_score), 0.5);
  assert.equal(Number(a.attempt.objective_max), 0.5);
  const review = await post(undefined, 1, id + '/revision', '/api', 'GET');
  assert.equal(review.status, 200);
  assert.equal(review.rows.grammar[0].correct, '');
  for (const other of [2, 3]) {
    assert.equal((await post(undefined, other, id + '/revision', '/api', 'GET')).status, 403);
  }
  const examReveal = await post({ module: 'grammar', questionId: '1' }, 1, id + '/revision/reveal');
  assert.equal(examReveal.rows.grammar[0].correct, 'das');
  assert.equal((await post(undefined, 1, id + '/paper', '/api', 'GET')).grammar.reviewRows[0].correct, 'das');
  assert.deepEqual(a.attempt, b.attempt);
  assert.equal(a.attempt.responses_json.writing.answers.letter, 'Hallo');
  assert.equal((await post({ ...last, responses: {} }, 1, path)).status, 409);
  assert.equal((await post(start)).status, 409);
  const practice = await post({ paperId: 'sample', mode: 'practice', targetModule: 'grammar' });
  assert.equal(practice.status, 201);
  const pid = practice.attempt.id;
  const receipt = await post(last, 1, pid + '/submit-module');
  assert.equal(receipt.attempt.status, 'pending_review');
  assert.equal(Number(receipt.attempt.objective_score), 0);
  const reveal = () => post({ module: 'grammar', questionId: '1' }, 1, pid + '/revision/reveal');
  const revise = value => post({ module: 'grammar', responses: { answers: { 1: value } },
    revisedScore: 999 }, 1, pid + '/revision', '/api/v1', 'PUT');
  const revised = await revise('der');
  assert.equal(Number(revised.revision.revised_score), 1);
  assert.equal(revised.attempt.responses_json.grammar.answers[1], 'das');
  assert.equal(revised.rows.grammar[0].correct, '');
  assert.equal((await reveal()).rows.grammar[0].correct, 'der');
  assert.equal((await revise('die')).status, 409);
  const reopened = await post(undefined, 1, pid + '/revision', '/api', 'GET');
  assert.equal(reopened.status, 200);
  assert.equal(reopened.rows.grammar[0].correct, 'der');
  assert.equal(reopened.revision.revised_responses_json.grammar.answers[1], 'der');
  assert.equal(Number(reopened.revision.revised_score), 1);
  assert.equal(reopened.attempt.responses_json.grammar.answers[1], 'das');
  assert.equal(reopened.attempt.objective_score, receipt.attempt.objective_score);
  assert.equal((await post(undefined, 1, pid + '/paper', '/api', 'GET')).grammar.reviewRows[0].correct, 'der');
});
