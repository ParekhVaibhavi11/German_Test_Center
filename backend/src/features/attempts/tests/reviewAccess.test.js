import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pool } from '../../../core/config/db.js';
import {
  getAttemptPaper, getAttemptRevision, revealRevisionQuestion, saveAttemptRevision,
} from '../services/attempts.service.js';

const owner = { id: 7, role: 'student' };
const reveal = { module: 'grammar', questionId: '1' };
const change = { module: 'grammar', responses: { answers: { 1: 'der' } } };

// Exercise the real permission, scoring and revision paths without a live database.
function fixture(t, mode, status) {
  const attempt = {
    id: 1, user_id: owner.id, mode, status, paper_id: 'sample',
    session_end_time: '2099-01-01T00:00:00Z',
    responses_json: { grammar: { answers: { 1: 'die', 2: 'das' } } },
    objective_score: 1, objective_max: 2,
  };
  const bundle = {
    paper: { id: 'sample' }, modules: ['grammar'], config: {},
    grammar: {
      data: { sections: [{ blocks: [1, 2].map(q => ({ type: 'textInput', q })) }] },
      answers: { answers: { 1: 'der', 2: 'das' } },
    },
  };
  let revision;
  const query = async (sql, args) => {
    if (['BEGIN', 'COMMIT', 'ROLLBACK'].includes(sql)) return {};
    if (sql.includes('FROM attempts ')) return { rows: [attempt] };
    if (sql.includes('FROM attempt_papers')) return { rows: [{ bundle }] };
    if (sql.includes('INSERT INTO attempt_revisions')) {
      revision = {
        revised_responses_json: JSON.parse(args[2]), revealed_questions_json: JSON.parse(args[3]),
        revised_score: args[4], revised_max: args[5],
      };
    } else if (!sql.includes('FROM attempt_revisions')) {
      assert.fail('Unexpected database operation: ' + sql);
    }
    return { rows: revision ? [structuredClone(revision)] : [] };
  };
  t.mock.method(pool, 'query', query);
  t.mock.method(pool, 'connect', async () => ({ query, release() {} }));
  return attempt;
}

for (const mode of ['practice', 'exam']) {
  test(mode + ' review is available after submission and keeps the official result', async t => {
    const attempt = fixture(t, mode, 'submitted');
    const original = structuredClone(attempt);
    assert.equal((await getAttemptRevision(owner, 1)).rows.grammar[0].correct, '');
    const saved = await saveAttemptRevision(owner, 1, change);
    assert.equal(saved.revision.revised_score, 2);
    assert.deepEqual(attempt, original);
    attempt.status = 'pending_review';
    const result = await revealRevisionQuestion(owner, 1, reveal);
    assert.equal(result.rows.grammar[0].correct, 'der');
    assert.equal(result.rows.grammar[1].correct, '');
    attempt.status = 'graded';
    assert.equal((await getAttemptPaper(owner, 1)).grammar.reviewRows[0].correct, 'der');
    assert.equal((await getAttemptRevision(owner, 1)).revision.revised_score, 2);
    for (const q of [1, 2]) {
      await assert.rejects(saveAttemptRevision(owner, 1, {
        module: 'grammar', responses: { answers: { [q]: 'die' } },
      }), { statusCode: 409 });
    }
  });
}

test('review reads, saves and reveals require the owning student and a finished attempt', async t => {
  const attempt = fixture(t, 'exam', 'graded');
  const deny = async (user, statusCode) => {
    await assert.rejects(getAttemptRevision(user, 1), { statusCode });
    await assert.rejects(saveAttemptRevision(user, 1, change), { statusCode });
    await assert.rejects(revealRevisionQuestion(user, 1, reveal), { statusCode });
  };
  await deny({ ...owner, id: 8 }, 403);
  for (const role of ['teacher', 'admin']) await deny({ ...owner, role }, 403);
  attempt.status = 'in_progress';
  await deny(owner, 400);
  const paper = await getAttemptPaper(owner, 1);
  assert.equal(paper.grammar.reviewRows, undefined);
  assert.equal(paper.grammar.answers, undefined);
});

test('review falls back to the paper bundle when attempt_papers has no snapshot', async t => {
  const attempt = {
    id: 1, user_id: owner.id, mode: 'practice', status: 'submitted', paper_id: 'sample',
    responses_json: { grammar: { answers: { 1: 'die', 2: 'das' } } },
    objective_score: 1, objective_max: 2,
  };
  const files = new Map([
    [path.join('sample', 'config.json'), JSON.stringify({ sections: ['reading', 'grammar'] })],
    [path.join('sample', 'reading', 'questions.json'), JSON.stringify({ sections: [{ blocks: [{ type: 'textInput', q: 10 }] }] })],
    [path.join('sample', 'reading', 'answers.json'), JSON.stringify({ answers: { 10: 'ja' } })],
    [path.join('sample', 'grammar', 'questions.json'), JSON.stringify({ sections: [{ blocks: [1, 2].map(q => ({ type: 'textInput', q })) }] })],
    [path.join('sample', 'grammar', 'answers.json'), JSON.stringify({ answers: { 1: 'der', 2: 'das' } })],
  ]);
  const matchFile = (p) => {
    for (const [rel, content] of files) {
      if (String(p).endsWith(rel)) return content;
    }
    return null;
  };
  t.mock.method(fs, 'access', async (p) => {
    if (String(p).endsWith('sample') || matchFile(p) !== null) return;
    throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' });
  });
  t.mock.method(fs, 'readFile', async (p) => {
    const content = matchFile(p);
    if (content !== null) return content;
    throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' });
  });

  let paperRow = { id: 'sample', name: 'Sample', level: 'B1', status: 'published' };
  let revision;
  const query = async (sql, args) => {
    if (['BEGIN', 'COMMIT', 'ROLLBACK'].includes(sql)) return {};
    if (sql.includes('FROM attempts ')) return { rows: [attempt] };
    if (sql.includes('FROM attempt_papers')) return { rows: [] };
    if (sql.includes('FROM test_papers')) return { rows: paperRow ? [paperRow] : [] };
    if (sql.includes('INSERT INTO attempt_revisions')) {
      revision = {
        revised_responses_json: JSON.parse(args[2]), revealed_questions_json: JSON.parse(args[3]),
        revised_score: args[4], revised_max: args[5],
      };
    } else if (!sql.includes('FROM attempt_revisions')) {
      assert.fail('Unexpected database operation: ' + sql);
    }
    return { rows: revision ? [structuredClone(revision)] : [] };
  };
  t.mock.method(pool, 'query', query);
  t.mock.method(pool, 'connect', async () => ({ query, release() {} }));

  const rev = await getAttemptRevision(owner, 1);
  assert.equal(rev.rows.grammar[0].correct, '');
  const saved = await saveAttemptRevision(owner, 1, change);
  assert.equal(saved.revision.revised_score, 2);
  const revealed = await revealRevisionQuestion(owner, 1, reveal);
  assert.equal(revealed.rows.grammar[0].correct, 'der');
  assert.equal((await getAttemptPaper(owner, 1)).grammar.reviewRows[0].correct, 'der');

  paperRow = null;
  await assert.rejects(getAttemptRevision(owner, 1), { statusCode: 404 });
});
