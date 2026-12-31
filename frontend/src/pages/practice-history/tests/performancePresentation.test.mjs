import test, { after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
import {
  percentage,
  attemptModules,
} from '../../../components/performanceModel.js';
import { attemptKind, groupPracticeAttempts } from '../utils/historyModel.js';

const server = await createServer({
  root: fileURLToPath(new URL('../../../../', import.meta.url)),
  configFile: false,
  ssr: { noExternal: ['react'] },
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
  plugins: [
    {
      name: 'performance-contract-fixtures',
      enforce: 'pre',
    resolveId(id) {
      if (id === 'react') return '\0performance-react';
        if (/(shared\/api\/(sessions|attempts)\.api|pages\/sessions\/api\/sessionsApi|pages\/exam\/api\/attemptsApi)\.js$/.test(id)) return '\0performance-api';
      },
      load(id) {
      if (id === '\0performance-react') return `
        export const useState = (initial) => globalThis.hookFixture.state(initial);
        export const useRef = (initial) => globalThis.hookFixture.state({current: initial})[0];
        export const useCallback = (callback) => callback;
        export const useEffect = (effect) => { globalThis.hookFixture.effects.push(effect); };
      `;
        if (id !== '\0performance-api') return;
        return [
          'fetchSessionBatches',
          'fetchBatchSessions',
          'fetchSessionParticipants',
          'fetchParticipantResult',
          'fetchStudentSessions',
          'fetchMyAttempts',
          'fetchAttemptDetail',
        ]
          .map(
            (name) =>
              `export const ${name} = (...args) => globalThis.performanceFixture.call('${name}', args);`
          )
          .join('\n');
      },
    },
  ],
});
const api = await server.ssrLoadModule('/src/pages/exam-results/api/examResultsApi.js');
const { useAsyncResource } = await server.ssrLoadModule('/src/hooks/useAsyncResource.js');
let calls;
let responses;
beforeEach(() => {
  calls = [];
  responses = {};
  globalThis.performanceFixture = {
    call(name, args) {
      calls.push({ name, args });
      return responses[name];
    },
  };
});
after(async () => {
  await server.close();
  delete globalThis.performanceFixture;
  delete globalThis.hookFixture;
});

test('score display preserves zero and never invents a percentage for missing marks', () => {
  assert.equal(percentage(0, 20), 0);
  assert.equal(percentage(15, 20), 75);
  assert.equal(percentage(null, 20), null);
  assert.equal(percentage(4, 0), null);
  assert.equal(percentage('bad', 20), null);
});
test('paper grouping keeps distinct attempts and does not mutate original history', () => {
  const attempts = [
    { id: 1, paper_id: 'P1', started_at: '2026-01-01' },
    { id: 2, paper_id: 'P1', started_at: '2026-02-01' },
    { id: 3, paper_id: 'P2', started_at: '2026-03-01' },
  ];
  const groups = groupPracticeAttempts(attempts);
  assert.deepEqual(
    groups[0].attempts.map((row) => row.id),
    [2, 1]
  );
  assert.equal(groups.length, 2);
  assert.deepEqual(
    attempts.map((row) => row.id),
    [1, 2, 3]
  );
});
test('module display retains Grammar and pending writing', () => {
  const modules = attemptModules({
    responses_json: { grammar: { score: 0, maxScore: 10 }, writing: {} },
    writing_score: null,
    writing_max: 20,
  });
  assert.equal(modules[0].key, 'grammar');
  assert.equal(modules[0].percentage, 0);
  assert.equal(modules[1].percentage, null);
});
test('result batches keep numeric aggregates with zero fallback', async () => {
  responses.fetchSessionBatches = {
    batches: [{ id: 10, name: 'A1', student_count: 0, exam_count: 2 }],
  };
  const [batch] = await api.loadResultBatches();
  assert.equal(batch.students, 0);
  assert.equal(batch.exams, 2);
  assert.equal(batch.pending, 0);
  assert.equal(batch.latest_exam_at, null);
});
test('staff session lookup uses the actual selected batch id', async () => {
  responses.fetchBatchSessions = {
    sessions: [{ id: 4, paper_id: 'P1', start_time: '2026-01-01', participant_count: 7 }],
  };
  const [session] = await api.loadResultSessions({ id: 10, name: 'A1' });
  assert.deepEqual(calls, [{ name: 'fetchBatchSessions', args: [10] }]);
  assert.equal(session.total_students, 7);
  assert.equal(session.completed, 0);
  assert.equal(session.pending, 0);
  assert.equal(session.batch_name, 'A1');
});
test('student results use owned endpoints and retain historical sessions', async () => {
  responses.fetchStudentSessions = {
    sessions: [{ id: 2, paper_id: 'P2', attempt_status: 'graded' }],
  };
  responses.fetchMyAttempts = {
    attempts: [
      { id: 20, session_id: 2, mode: 'exam' },
      { id: 30, session_id: 3, mode: 'exam' },
      { id: 31, session_id: 3, mode: 'exam' },
      { id: 40, mode: 'practice' },
    ],
  };
  const rows = await api.loadOwnedResultSessions();
  assert.equal(rows.length, 2);
  assert.equal(rows[0].own_status, 'submitted');
  assert.deepEqual(
    rows[1].attempts.map((row) => row.id),
    [30, 31]
  );
  assert.deepEqual(calls.map((call) => call.name).sort(), [
    'fetchMyAttempts',
    'fetchStudentSessions',
  ]);
});
test('staff result selection preserves session and student IDs and stored answers', async () => {
  const answers = { grammar: { answers: { 1: 'a' } } };
  responses.fetchParticipantResult = {
    session: { batch_name: 'A1' },
    result: { attempt_id: 50, attempt_status: 'pending_review', responses_json: answers },
  };
  const detail = await api.loadResultDetail({ id: 4 }, { student_id: 7 });
  assert.deepEqual(calls, [{ name: 'fetchParticipantResult', args: [4, 7] }]);
  assert.equal(detail.id, 50);
  assert.equal(detail.status, 'pending_review');
  assert.equal(detail.responses_json, answers);
});
test('student without an attempt returns an empty unattempted result without calling API', async () => {
  const detail = await api.loadResultDetail({ id: 4, test_id: 'a1-test-1', attempts: [] });
  assert.equal(calls.length, 0);
  assert.equal(detail.id, null);
  assert.equal(detail.status, 'absent');
  assert.deepEqual(detail.responses_json, {});
});

test('changing browse scope hides previous rows before the next effect runs', async () => {
  const slots = [];
  let cursor = 0;
  globalThis.hookFixture = {
    effects: [],
    state(initial) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = typeof initial === 'function' ? initial() : initial;
      return [slots[index], (value) => { slots[index] = typeof value === 'function' ? value(slots[index]) : value; }];
    },
  };
  const render = (scope, load) => { cursor = 0; globalThis.hookFixture.effects = []; return useAsyncResource(load, [scope]); };
  globalThis.window = { addEventListener() {}, removeEventListener() {} };
  try {
    render('batches', async () => [{ batch: { id: 1 } }]);
    globalThis.hookFixture.effects[0]();
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(render('batches', async () => []).data[0].batch.id, 1);
    const studentScope = render('students', async () => [{ user: { id: 7 } }]);
    assert.equal(studentScope.data, null);
    assert.equal(studentScope.loading, true);
    globalThis.hookFixture.effects[0]();
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(render('students', async () => []).data[0].user.id, 7);
  } finally { delete globalThis.window; delete globalThis.hookFixture; }
});

test('attemptKind keeps in-progress full tests in full even when only one module is submitted', () => {
  assert.equal(
    attemptKind({
      target_module: null,
      paper_modules: ['listening', 'reading', 'grammar', 'writing'],
      responses_json: { listening: { score: 2, maxScore: 5 } },
    }),
    'full'
  );
  assert.equal(
    attemptKind({
      target_module: 'listening',
      paper_modules: ['listening', 'reading'],
      responses_json: {},
    }),
    'listening'
  );
});
