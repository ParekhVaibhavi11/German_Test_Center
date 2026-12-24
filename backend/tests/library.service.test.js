import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const root = await mkdtemp(path.join(tmpdir(), 'cbt-library-'));
process.env.TESTS_ROOT = root;
after(() => rm(root, { recursive: true, force: true }));
const { pool } = await import('../src/core/config/db.js');
const service = await import('../src/features/library/services/library.service.js');
const student = { id: 7, role: 'student' };
const paper = { id: 'sample', name: 'Fixture', status: 'published', level: 'A2' };
const config = { durations: { reading: 17 } };
for (const [file, data] of Object.entries({
  'config.json': config,
  'reading/questions.json': { durationMinutes: 11 },
  'reading/answers.json': {},
  'writing/tasks.json': { tasks: [] },
  'grammar/questions.json': {},
})) {
  const dest = path.join(root, paper.id, file);
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, JSON.stringify(data));
}

// Queue only the expected SELECT results. No connection is opened.
function queries(t, ...results) {
  const calls = [];
  t.mock.method(pool, 'query', async (sql, params) => {
    calls.push({ sql, params });
    assert.match(sql, /^SELECT/);
    assert.ok(results.length, 'unexpected query');
    return { rows: results.shift() };
  });
  t.after(() => assert.equal(results.length, 0));
  return calls;
}

test('individual A2 takes precedence and student filters include publication, category and search', async t => {
  const counts = { all: 1, published: 1 };
  const calls = queries(t, [{ course_level: 'A2' }], [paper], [counts]);
  const result = await service.listLibrary(student, { categoryId: '8', q: ' Demo ', status: 'draft' });
  assert.deepEqual(result, { allowedLevels: ['A2'], counts, papers: [{ ...paper, modules: ['reading', 'writing'] }] });
  assert.match(calls[1].sql, /tp.status = 'published'/);
  assert.deepEqual(calls[1].params, [['A2'], 8, '%demo%']);
});

test('active student batches supply multiple eligible levels and category filter', async t => {
  const calls = queries(t, [{ course_level: 'C1' }], [{ level: 'A1' }, { level: 'B1' }, { level: 'C1' }], []);
  const result = await service.listLibraryCategories(student, { level: 'B1' });
  assert.deepEqual(result, { categories: [], allowedLevels: ['A1', 'B1'] });
  assert.match(calls[1].sql, /member_role = 'student'\s+AND b.is_active = TRUE/);
  assert.deepEqual(calls[2].params, [['A1', 'B1'], 'B1']);
});

test('no levels returns empty lists without counts', async t => {
  queries(t, [], [], [], []);
  assert.deepEqual(await service.listLibrary(student, {}), { papers: [], allowedLevels: [] });
  assert.deepEqual(await service.listLibraryCategories(student, {}), { categories: [], allowedLevels: [] });
});

test('staff status filters, validated modules and missing package fallback', async t => {
  const calls = queries(t, [{ ...paper, validation: { modules: ['grammar'] } }, { id: 'missing' }], [{}]);
  const result = await service.listLibrary({ role: 'teacher' }, { status: 'draft' });
  assert.deepEqual(calls[0].params, ['draft']);
  assert.deepEqual(result.papers.map(p => p.modules), [['grammar'], []]);
  assert.ok(!('allowedLevels' in result));
});

test('published course bundle includes corrections and optional writing answers', async t => {
  const corrections = [{ module: 'reading', question_id: '1' }];
  queries(t, [paper], [{ course_level: 'A2' }], corrections);
  const bundle = await service.getPaperBundle(student, paper.id);
  assert.deepEqual(bundle.modules, ['reading', 'writing']);
  assert.deepEqual(bundle.writing.answers, {});
  assert.deepEqual(bundle.corrections, corrections);
});

test('published paper outside the individual course still requires assignment', async t => {
  queries(t, [paper], [{ course_level: 'B1' }], []);
  await assert.rejects(service.getPaperBundle(student, paper.id), { statusCode: 403 });
});

for (const state of ['assigned', 'cancelled', 'inactive', 'nonmember']) {
  test('draft session access for ' + state, async t => {
    const allowed = state === 'assigned';
    const calls = queries(t, [{ ...paper, status: 'draft' }], [{ course_level: 'A2' }],
      allowed ? [{}] : [], ...(allowed ? [[]] : []));
    const result = service.getPaperBundle(student, paper.id);
    if (allowed) assert.deepEqual((await result).config, config);
    else await assert.rejects(result, { statusCode: 403 });
    assert.match(calls[2].sql, /bm.batch_id = es.batch_id AND bm.user_id = \$1 AND bm.member_role = 'student'/);
    assert.match(calls[2].sql, /es.status <> 'cancelled'\s+AND es.is_active = TRUE/);
    assert.deepEqual(calls[2].params, [student.id, paper.id]);
  });
}

test('details prefer configured duration and staff module reads preserve payloads', async t => {
  queries(t, [paper], [], [paper]);
  assert.deepEqual(await service.getPaperDetails(paper.id), { paper, corrections: [], durations: { reading: 17 } });
  assert.deepEqual(await service.getModuleQuestions(paper.id, 'writing'), { questions: { tasks: [] }, answers: {} });
  assert.deepEqual(await service.getModuleBundle(paper.id, 'reading'), { config, data: { durationMinutes: 11 }, answers: {} });
});

test('missing paper, missing config and missing modules return distinct errors', async t => {
  queries(t, [], [{ ...paper, id: 'missing' }], []);
  const admin = { role: 'admin' };
  await assert.rejects(service.getPaperBundle(admin, 'missing'), { message: 'Test paper not found', statusCode: 404 });
  await assert.rejects(service.getPaperBundle(admin, 'missing'), { message: 'Test paper bundle not found', statusCode: 404 });
  await assert.rejects(service.getModuleQuestions('sample', 'listening'), { statusCode: 404 });
  await assert.rejects(service.getModuleBundle('sample', 'listening'), { statusCode: 404 });
});
