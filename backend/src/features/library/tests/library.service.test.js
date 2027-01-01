import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const root = await mkdtemp(path.join(tmpdir(), 'cbt-library-'));
process.env.TESTS_ROOT = root;
after(() => rm(root, { recursive: true, force: true }));
const { pool } = await import('../../../core/config/db.js');
const service = await import('../services/library.service.js');
const student = { id: 7, role: 'student' };
const paper = { id: 'sample', name: 'Fixture', status: 'published', level: 'A2', category_slug: 'worksheet' };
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
  assert.match(calls[1].sql, /tp\.usage_mode = 'practice'/);
  assert.deepEqual(calls[1].params, [['A2'], 8, '%demo%']);
});

test('individual multi-level course_levels takes precedence over batches and exposes all selected levels', async t => {
  const counts = { all: 1, published: 1 };
  const calls = queries(t, [{ course_levels: ['A1', 'A2'], course_level: 'A1' }], [paper], [counts]);
  const result = await service.listLibrary(student, {});
  assert.deepEqual(result, {
    allowedLevels: ['A1', 'A2'],
    counts,
    papers: [{ ...paper, modules: ['reading', 'writing'] }],
  });
  assert.deepEqual(calls[1].params, [['A1', 'A2']]);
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

test('staff type filter matches test_categories name across levels', async t => {
  const calls = queries(t, [paper], [{}]);
  const result = await service.listLibrary({ role: 'teacher' }, { type: 'Worksheet' });
  assert.match(calls[0].sql, /tc\.name = \$1/);
  assert.deepEqual(calls[0].params, ['Worksheet']);
  assert.equal(result.papers.length, 1);
});

test('staff status filters, validated modules and missing package fallback', async t => {
  const calls = queries(t, [{ ...paper, validation: { modules: ['grammar'] } }, { id: 'missing' }], [{}]);
  const result = await service.listLibrary({ role: 'teacher' }, { status: 'draft' });
  assert.deepEqual(calls[0].params, ['draft']);
  assert.deepEqual(result.papers.map(p => p.modules), [['grammar'], []]);
  assert.ok(!('allowedLevels' in result));
});

test('published candidate bundle excludes corrections and writing answers', async t => {
  queries(t, [paper], [{ course_level: 'A2' }]);
  const bundle = await service.getPaperBundle(student, paper.id);
  assert.deepEqual(bundle.modules, ['reading', 'writing']);
  assert.equal(bundle.writing.answers, undefined);
  assert.equal(bundle.corrections, undefined);
});

test('published paper outside the individual course still requires assignment', async t => {
  queries(t, [paper], [{ course_level: 'B1' }], []);
  await assert.rejects(service.getPaperBundle(student, paper.id), { statusCode: 403 });
});

test('non-worksheet published paper is rejected in practice mode and allowed only via assignment', async t => {
  const fullPaper = { ...paper, category_slug: 'full-test' };
  queries(t, [fullPaper], [{ course_level: 'A2' }]);
  await assert.rejects(service.accessiblePaper(student, fullPaper.id, true), { statusCode: 403 });

  queries(t, [fullPaper], [{ course_level: 'A2' }], []);
  await assert.rejects(service.accessiblePaper(student, fullPaper.id, false), { statusCode: 403 });

  queries(t, [fullPaper], [{ course_level: 'A2' }], [{}]);
  const allowed = await service.accessiblePaper(student, fullPaper.id, false);
  assert.equal(allowed.id, fullPaper.id);
});

for (const state of ['assigned', 'cancelled', 'inactive', 'nonmember']) {
  test('draft session access for ' + state, async t => {
    const allowed = state === 'assigned';
    const calls = queries(t, [{ ...paper, status: 'draft' }], [{ course_level: 'A2' }],
      allowed ? [{}] : []);
    const result = service.getPaperBundle(student, paper.id);
    if (allowed) assert.deepEqual((await result).config.durations, config.durations);
    else await assert.rejects(result, { statusCode: 403 });
    assert.match(calls[2].sql, /bm.batch_id = es.batch_id AND bm.user_id = \$1 AND bm.member_role = 'student'/);
    assert.match(calls[2].sql, /es.status <> 'cancelled'\s+AND es.is_active = TRUE/);
    assert.deepEqual(calls[2].params, [student.id, paper.id]);
  });
}

test('details prefer configured duration and staff module reads preserve payloads', async t => {
  queries(t, [paper], [], [], [], [paper], [paper]);
  const details = await service.getPaperDetails(paper.id);
  assert.equal(details.paper.id, paper.id);
  assert.equal(details.paper.package_integrity, 'unhashed');
  assert.deepEqual(details.corrections, []);
  assert.deepEqual(details.durations, { reading: 17 });
  assert.deepEqual(details.replacements, []);
  assert.deepEqual(details.versions, []);
  assert.deepEqual(await service.getModuleQuestions(paper.id, 'writing'), { questions: { tasks: [] }, answers: {} });
  assert.deepEqual(await service.getModuleBundle(paper.id, 'reading'), { config, data: { durationMinutes: 11 }, answers: {} });
});

test('missing paper, missing config and missing modules return distinct errors', async t => {
  queries(t, [], [{ ...paper, id: 'missing' }], [], []);
  const admin = { role: 'admin' };
  await assert.rejects(service.getPaperBundle(admin, 'missing'), { message: 'Test paper not found', statusCode: 404 });
  await assert.rejects(service.getPaperBundle(admin, 'missing'), { message: 'Test paper bundle not found', statusCode: 404 });
  await assert.rejects(service.getModuleQuestions('sample', 'listening'), { statusCode: 404 });
  await assert.rejects(service.getModuleBundle('sample', 'listening'), { statusCode: 404 });
});

test('saveCorrection validates answers, preserves original marks, and blocks writing/wordSearch', async (t) => {
  const corrPaper = { id: 'corr-fixture', name: 'CorrFixture', status: 'published', level: 'A1' };
  await mkdir(path.join(root, corrPaper.id, 'reading'), { recursive: true });
  await writeFile(path.join(root, corrPaper.id, 'config.json'), JSON.stringify({ sections: ['reading'] }));
  await writeFile(
    path.join(root, corrPaper.id, 'reading/questions.json'),
    JSON.stringify({
      sections: [
        {
          title: 'Teil 1',
          blocks: [
            { type: 'choice', q: 1, prompt: 'Choose', options: { a: 'der', b: 'die', c: 'das' } },
            { type: 'wordSearch', q: 2, prompt: 'Find words' },
          ],
        },
      ],
    })
  );
  await writeFile(
    path.join(root, corrPaper.id, 'reading/answers.json'),
    JSON.stringify({
      answers: { 1: { acceptedAnswers: ['a'], marks: 2 } },
      wordSearch: { question: 2, acceptedAnswers: ['HALLO'] },
    })
  );

  const staff = { id: 3, role: 'teacher' };

  await assert.rejects(
    () => service.saveCorrection(staff, corrPaper.id, 'writing', '1', { updatedAnswer: 'x' }),
    /manually evaluated/i
  );

  t.mock.method(pool, 'query', async (sql, params) => {
    if (/FROM test_papers\b/i.test(sql)) return { rows: [corrPaper] };
    if (/FROM question_corrections WHERE test_id/i.test(sql)) return { rows: [] };
    if (/INSERT INTO question_corrections/i.test(sql)) {
      return {
        rows: [
          {
            id: 10,
            test_id: params[0],
            module: params[1],
            question_id: params[2],
            correction_json: JSON.parse(params[3]),
            updated_by: params[4],
          },
        ],
      };
    }
    throw new Error(`Unexpected SQL: ${sql}`);
  });

  await assert.rejects(
    () => service.saveCorrection(staff, corrPaper.id, 'reading', '2', { updatedAnswer: ['HI'] }),
    /Word Search/i
  );

  await assert.rejects(
    () => service.saveCorrection(staff, corrPaper.id, 'reading', '1', { updatedAnswer: 'z' }),
    /not one of the options/i
  );

  const saved = await service.saveCorrection(staff, corrPaper.id, 'reading', '1', {
    updatedAnswer: { acceptedAnswers: ['b', 'c'], marks: 99 },
  });
  assert.deepEqual(saved.correction.correction_json, {
    updatedAnswer: { acceptedAnswers: ['b', 'c'], marks: 2 },
  });
});

test('removeCorrection restores original answer and guards against ordering conflicts', async (t) => {
  const orderPaper = { id: 'order-fixture', name: 'OrderFixture', status: 'published', level: 'A1' };
  await mkdir(path.join(root, orderPaper.id, 'reading'), { recursive: true });
  await writeFile(path.join(root, orderPaper.id, 'config.json'), JSON.stringify({ sections: ['reading'] }));
  await writeFile(
    path.join(root, orderPaper.id, 'reading/questions.json'),
    JSON.stringify({
      sections: [
        {
          title: 'Teil 1',
          blocks: [
            {
              type: 'conversationOrdering',
              items: [
                { id: 'l1', position: 1, example: true },
                { id: 'l2', q: 1 },
                { id: 'l3', q: 2 },
              ],
            },
          ],
        },
      ],
    })
  );
  await writeFile(
    path.join(root, orderPaper.id, 'reading/answers.json'),
    JSON.stringify({ answers: { 1: '2', 2: '3' } })
  );

  let deleted = false;
  let swapped = true;
  t.mock.method(pool, 'query', async (sql) => {
    if (/^DELETE FROM question_corrections/i.test(sql)) {
      deleted = true;
      return { rows: [] };
    }
    if (/FROM test_papers\b/i.test(sql)) return { rows: [orderPaper] };
    if (/^SELECT.*FROM question_corrections WHERE test_id/i.test(sql)) {
      return {
        rows: swapped
          ? [
              { module: 'reading', question_id: '1', correction_json: { updatedAnswer: '3' } },
              { module: 'reading', question_id: '2', correction_json: { updatedAnswer: '2' } },
            ]
          : [{ module: 'reading', question_id: '1', correction_json: { updatedAnswer: '3' } }],
      };
    }
    throw new Error(`Unexpected SQL: ${sql}`);
  });

  await assert.rejects(
    () => service.removeCorrection(orderPaper.id, 'reading', '1'),
    /can only be used once/i
  );
  assert.equal(deleted, false);

  swapped = false;
  const res = await service.removeCorrection(orderPaper.id, 'reading', '1');
  assert.equal(deleted, true);
  assert.match(res.message, /restored/i);
});
