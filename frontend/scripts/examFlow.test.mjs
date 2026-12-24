import test, { after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';

// Load the real flow, storage adapter and grading with in-memory state and API doubles.
const server = await createServer({
  root: fileURLToPath(new URL('../', import.meta.url)),
  configFile: false,
  ssr: { noExternal: ['react'] },
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
  plugins: [{
    name: 'exam-fixtures',
    enforce: 'pre',
    resolveId(id) {
      if (id === 'react' || /\/(testService|attempts.api)\.js$/.test(id)) return '\0exam-fixtures';
    },
    load(id) {
      if (id === '\0exam-fixtures') return `
        export const useState = value => globalThis.fixture.state(value);
        export const testService = { getTestById: () => globalThis.fixture.paper };
        export const startOrResumeAttempt = params => globalThis.fixture.start(params);
        export const recordAttemptWarning = (id, reason) => ({ attempt: { id, warning_count: 3, warning_events: [reason] } });
        export const submitAttemptModule = (id, data) => globalThis.fixture.submit(id, data);
        export const fetchAttemptDetail = id => ({ attempt: { id, status: 'submitted' } });
      `;
    },
  }],
});
after(async () => {
  await server.close();
  delete globalThis.window;
  delete globalThis.fixture;
});
const { useExamFlow } = await server.ssrLoadModule('/src/features/exam/hooks/useExamFlow.js');
const { attemptService } = await server.ssrLoadModule('/src/services/attemptService.js');
let slots, cursor, starts, submissions;
const render = () => {
  cursor = 0;
  return useExamFlow({ role: 'student', name: 'Fixture' });
};

beforeEach(() => {
  slots = [];
  starts = [];
  submissions = [];
  const store = new Map();
  globalThis.window = { localStorage: {
    getItem: key => store.get(key),
    setItem: (key, value) => store.set(key, value),
    removeItem: key => store.delete(key),
  } };
  globalThis.fixture = {
    paper: {
      id: 'sample', modules: ['grammar', 'writing', 'reading'],
      reading: { id: 'r', answerKey: { 1: 'ja' } },
      writing: { id: 'w', durationMinutes: 17 },
      grammar: { id: 'g', answerKey: { 1: 'das' } },
    },
    state(initial) {
      const i = cursor++;
      if (!(i in slots)) slots[i] = typeof initial === 'function' ? initial() : initial;
      return [slots[i], value => { slots[i] = typeof value === 'function' ? value(slots[i]) : value; }];
    },
    start(params) {
      starts.push(params);
      return { attempt: { id: 42, warning_count: 2 } };
    },
    submit(id, data) {
      submissions.push({ id, ...data });
      return { attempt: { id } };
    },
  };
});

test('practice starts immediately, restores selection and draft on remount and returns to practice', async () => {
  await render().startSelectedTest('sample', 'grammar');
  assert.equal(render().screen, 'grammar');
  assert.equal(starts[0].mode, 'practice');
  attemptService.saveModuleAnswers(fixture.paper.grammar, { 1: 'das' });
  render().exitToLibrary();
  assert.equal(render().portalSection, 'practice');
  assert.equal(render().portalReturnKey, 1);
  slots = [];
  assert.equal(render().initialTestId, 'sample');
  await render().startSelectedTest('sample', 'grammar');
  await render().completeModule('grammar', 'done');
  assert.equal(submissions[0].score, 1);
  assert.equal(submissions[0].id, 42);
  assert.equal(attemptService.getModuleStatuses(fixture.paper).grammar.reason, 'done');
});

test('loading failure clears the selected test and loading indicator without starting', async t => {
  t.mock.method(console, 'error', () => {});
  globalThis.alert = t.mock.fn();
  t.after(() => { delete globalThis.alert; });
  attemptService.saveSelectedTestId('missing');
  Object.defineProperty(fixture, 'paper', { get() { throw new Error('missing'); } });
  await render().startSelectedTest('missing');
  assert.equal(attemptService.getSelectedTestId(), null);
  assert.equal(render().loadingTestId, null);
  assert.equal(render().screen, 'select');
  assert.equal(starts.length, 0);
  assert.equal(globalThis.alert.mock.callCount(), 1);
});

test('scheduled start waits for confirmation and retains session, timing and warnings', async () => {
  await render().startSelectedTest('sample', null, { mode: 'exam', sessionId: 9, sessionDurationMinutes: 52 });
  assert.equal(render().screen, 'instructions');
  assert.equal(starts.length, 0);
  assert.equal(render().examFlow.sessionDurationMinutes, 52);
  await render().proceed();
  assert.deepEqual(starts, [{ paperId: 'sample', sessionId: 9, mode: 'exam' }]);
  await render().handleExamWarning('blur');
  assert.deepEqual(render().activeAttempt, { id: 42, warning_count: 3, warning_events: ['blur'] });
  render().exitToLibrary();
  assert.equal(render().portalSection, 'assigned');
});

test('one submission per completion, direct answers, saved writing, transition and final result', async () => {
  await render().startSelectedTest('sample');
  assert.equal(render().screen, 'reading');
  await render().completeModule('reading', 'done', { 1: 'ja' });
  assert.equal(render().screen, 'transition');
  assert.equal(render().currentTest[render().nextModule].durationMinutes, 17);
  render().startNext();
  attemptService.saveWritingResponses(fixture.paper.writing, { part2: 'Text' });
  await render().completeModule('writing', 'done');
  render().startNext();
  await render().completeModule('grammar', 'done', { 1: 'das' });
  assert.deepEqual(submissions.map(s => [s.module, s.isFinal, s.score]), [
    ['reading', false, 1], ['writing', false, undefined], ['grammar', true, 1],
  ]);
  assert.equal(render().completedAttempt.responses_json.writing.answers.part2, 'Text');
  assert.equal(render().screen, 'result');
  render().returnFromResult();
  assert.equal(render().portalSection, 'practice');
  assert.equal(render().activeAttempt, null);
});

test('failed save blocks transition and result until retry succeeds', async t => {
  const warnings = t.mock.method(console, 'warn', () => {});
  fixture.submit = () => { throw new Error('offline'); };
  await render().startSelectedTest('sample');
  const firstAttempt = await render().completeModule('reading', 'done', { 1: 'ja' });
  assert.equal(firstAttempt.ok, false);
  assert.equal(render().screen, 'reading');
  assert.equal(render().submissionError.moduleId, 'reading');
  assert.equal(render().submissionError.message, 'offline');
  assert.equal(attemptService.getModuleStatuses(fixture.paper).reading, undefined);

  // Retry succeeds and advances to transition
  fixture.submit = (id, data) => {
    submissions.push({ id, ...data });
    return { attempt: { id } };
  };
  const retryRes = await render().retrySubmission();
  assert.equal(retryRes.ok, true);
  assert.equal(render().screen, 'transition');
  assert.equal(render().submissionError, null);
  assert.equal(attemptService.getModuleStatuses(fixture.paper).reading.reason, 'done');
  assert.equal(warnings.mock.callCount(), 1);
});
