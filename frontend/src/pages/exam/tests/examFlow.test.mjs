import test, { after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';

// Load the real flow, storage adapter and grading with in-memory state and API doubles.
const server = await createServer({
  root: fileURLToPath(new URL('../../../../', import.meta.url)),
  configFile: false,
  ssr: { noExternal: ['react'] },
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
  plugins: [{
    name: 'exam-fixtures',
    enforce: 'pre',
    resolveId(id) {
      if (id === 'react' || /\/(testService|attemptsApi|attempts\.api)\.js$/.test(id)) return '\0exam-fixtures';
    },
    load(id) {
      if (id === '\0exam-fixtures') return `
        export const useRef = current => globalThis.fixture.state({ current })[0];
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
const { useExamFlow } = await server.ssrLoadModule('/src/pages/exam/hooks/useExamFlow.js');
const { attemptService } = await server.ssrLoadModule('/src/pages/exam/services/attemptService.js');
let slots, cursor, starts, submissions;
const render = () => {
  cursor = 0;
  return useExamFlow({ id: 7, role: 'student', name: 'Fixture' });
};

let fixture;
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
  fixture = globalThis.fixture = {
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
      return { attempt: { id: 42, warning_count: 2, user_id: 7, paper_id: params.paperId,
        mode: params.mode, session_id: params.sessionId, status: 'in_progress', responses_json: {} } };
    },
    submit(id, data) {
      submissions.push({ id, ...data });
      const flow = render();
      const responses_json = { ...flow.activeAttempt.responses_json,
        [data.module]: { answers: data.responses, submittedAt: 'saved' } };
      const done = flow.examFlow.sequence.every(key => responses_json[key]);
      return { attempt: { ...flow.activeAttempt, id, responses_json,
        status: done ? 'pending_review' : 'in_progress' } };
    },
  };
});

test('practice shows module ready card first, restores selection and draft on remount and returns to practice', async () => {
  await render().startSelectedTest('sample', 'grammar');
  assert.equal(render().screen, 'transition');
  assert.equal(render().nextModule, 'grammar');
  assert.equal(starts[0].mode, 'practice');
  render().startNext();
  assert.equal(render().screen, 'grammar');
  attemptService.saveModuleAnswers(fixture.paper.grammar, { 1: 'das' });
  render().exitToLibrary();
  assert.equal(render().portalSection, 'practice');
  assert.equal(render().portalReturnKey, 1);
  slots = [];
  assert.equal(render().initialTestId, 'sample');
  await render().startSelectedTest('sample', 'grammar');
  render().startNext();
  await render().completeModule('grammar', 'done');
  assert.equal(starts[0].targetModule, 'grammar');
  assert.deepEqual(submissions[0].responses, { 1: 'das' });
  assert.ok(!('score' in submissions[0]));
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
  assert.equal(render().screen, 'transition');
  assert.equal(render().nextModule, 'grammar');
  assert.equal(starts.length, 0);
  assert.equal(render().examFlow.sessionDurationMinutes, 52);
  await render().proceed();
  assert.deepEqual(starts, [{ paperId: 'sample', sessionId: 9, mode: 'exam' }]);
  await render().handleExamWarning('blur');
  assert.equal(render().activeAttempt.warning_count, 3);
  assert.deepEqual(render().activeAttempt.warning_events, ['blur']);
  render().exitToLibrary();
  assert.equal(render().portalSection, 'assigned');
});

const launch = () => render().startSelectedTest('sample', null, { mode: 'exam', sessionId: 9 });

test('failed start and wrong identity stay on transition until retry', async () => {
  await launch();
  const start = fixture.start;
  fixture.start = () => { throw new Error('offline'); };
  await render().proceed();
  assert.equal(render().screen, 'transition');
  assert.equal(render().startError.message, 'offline');
  fixture.start = params => start({ ...params, sessionId: 19 });
  await render().proceed();
  assert.equal(render().activeAttempt, null);
  assert.equal(render().screen, 'transition');
  fixture.start = start;
  await render().proceed();
  assert.equal(render().screen, 'grammar');
});

test('double click sends one request and Back invalidates delayed admission', async () => {
  await launch();
  let finish;
  const start = fixture.start;
  fixture.start = params => new Promise(resolve => {
    const result = start(params);
    finish = () => resolve(result);
  });
  const flow = render();
  const pending = flow.proceed();
  const duplicate = flow.proceed();
  assert.equal(starts.length, 1);
  render().exitToLibrary();
  finish();
  await Promise.all([pending, duplicate]);
  assert.equal(render().screen, 'select');
  assert.equal(render().activeAttempt, null);
});

test('resume skips saved modules and rejects an empty or mismatched receipt', async () => {
  fixture.paper.config = { sections: ['reading', 'grammar', 'writing'] };
  fixture.paper.id = 'config-alias';
  await launch();
  const start = fixture.start;
  fixture.start = params => {
    const result = start(params);
    result.attempt.responses_json.reading = { submittedAt: 'saved' };
    return result;
  };
  await render().proceed();
  assert.equal(starts[0].paperId, 'sample');
  assert.equal(render().screen, 'grammar');
  fixture.submit = () => ({});
  const answers = { 1: 'das' };
  await render().completeModule('grammar', 'submitted', answers);
  assert.equal(render().screen, 'grammar');
  assert.deepEqual(render().submissionError.answers, answers);
  assert.equal(attemptService.getModuleStatuses(fixture.paper).grammar, undefined);
  fixture.submit = () => ({ attempt: { ...render().activeAttempt, id: 99 } });
  assert.equal((await render().retrySubmission()).ok, false);
  fixture.submit = (id, data) => ({ attempt: { ...render().activeAttempt,
    responses_json: { grammar: { submittedAt: 'saved', answers: data.responses } } } });
  assert.equal((await render().retrySubmission()).ok, true);
  assert.equal(render().nextModule, 'writing');
});

test('scheduled completion cannot fall through to a local result without an ID', async () => {
  await launch();
  const result = await render().completeModule('grammar', 'submitted', {});
  assert.equal(result.ok, false);
  assert.equal(render().screen, 'transition');
  assert.equal(submissions.length, 0);
});

test('a delayed scheduled save cannot navigate after returning to the portal', async () => {
  await launch();
  await render().proceed();
  let finish;
  fixture.submit = () => new Promise(resolve => { finish = resolve; });
  const current = render();
  const pending = current.completeModule('grammar', 'submitted', {});
  assert.equal((await current.completeModule('grammar', 'submitted', {})).ok, false);
  current.exitToLibrary();
  finish({ attempt: { ...current.activeAttempt, responses_json: {
    grammar: { submittedAt: 'saved', answers: {} },
  } } });
  assert.equal((await pending).ok, false);
  assert.equal(render().screen, 'select');
  assert.equal(render().submissionError, null);
});

test('grammar-only paper needs a matching final receipt and retries the same answers', async () => {
  fixture.paper.modules = ['grammar'];
  await launch();
  await render().proceed();
  const answers = { 1: 'das' };
  const receipt = { ...render().activeAttempt, status: 'pending_review',
    responses_json: { grammar: { submittedAt: 'saved', answers: {} } } };
  fixture.submit = () => ({ attempt: receipt });
  assert.equal((await render().completeModule('grammar', 'submitted', answers)).ok, false);
  assert.equal(render().screen, 'grammar');
  fixture.submit = (id, data) => {
    assert.equal(id, 42);
    assert.ok(!('isFinal' in data));
    assert.deepEqual(data.responses, answers);
    receipt.responses_json.grammar.answers = data.responses;
    return { attempt: receipt };
  };
  assert.equal((await render().retrySubmission()).ok, true);
  assert.equal(render().screen, 'result');
  assert.equal(render().completedAttempt.id, 42);
});

test('one submission per completion, direct answers, saved writing, transition and final result', async () => {
  fixture.paper.config = { sections: ['reading', 'writing', 'grammar'] };
  await render().startSelectedTest('sample');
  assert.equal(render().screen, 'transition');
  assert.equal(render().nextModule, 'reading');
  render().startNext();
  assert.equal(render().screen, 'reading');
  await render().completeModule('reading', 'done', { 1: 'ja' });
  assert.equal(render().screen, 'transition');
  assert.equal(render().currentTest[render().nextModule].durationMinutes, 17);
  render().startNext();
  attemptService.saveWritingResponses(fixture.paper.writing, { part2: 'Text' });
  await render().completeModule('writing', 'done');
  render().startNext();
  await render().completeModule('grammar', 'done', { 1: 'das' });
  assert.deepEqual(submissions.map(s => s.module), ['reading', 'writing', 'grammar']);
  assert.ok(submissions.every(s => !('score' in s || 'maxScore' in s || 'isFinal' in s)));
  assert.equal(render().completedAttempt.responses_json.writing.answers.part2, 'Text');
  assert.equal(render().screen, 'result');
  render().returnFromResult();
  assert.equal(render().portalSection, 'practice');
  assert.equal(render().activeAttempt, null);
});

test('failed save blocks transition and result until retry succeeds', async t => {
  const warnings = t.mock.method(console, 'warn', () => {});
  fixture.paper.config = { sections: ['reading', 'writing', 'grammar'] };
  const submit = fixture.submit;
  fixture.submit = () => { throw new Error('offline'); };
  await render().startSelectedTest('sample');
  render().startNext();
  const firstAttempt = await render().completeModule('reading', 'done', { 1: 'ja' });
  assert.equal(firstAttempt.ok, false);
  assert.equal(render().screen, 'reading');
  assert.equal(render().submissionError.moduleId, 'reading');
  assert.equal(render().submissionError.message, 'offline');
  assert.equal(attemptService.getModuleStatuses(fixture.paper).reading, undefined);

  fixture.submit = submit;
  const retryRes = await render().retrySubmission();
  assert.equal(retryRes.ok, true);
  assert.equal(render().screen, 'transition');
  assert.equal(render().submissionError, null);
  assert.equal(attemptService.getModuleStatuses(fixture.paper).reading.reason, 'done');
  assert.equal(warnings.mock.callCount(), 1);
});
