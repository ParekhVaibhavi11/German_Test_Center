import test from 'node:test';
import assert from 'node:assert/strict';
import { buildUnattemptedResult, loadResultDetail } from '../api/examResultsApi.js';

test('buildUnattemptedResult creates an empty exam result without answers', () => {
  const session = {
    id: 'sess-1',
    test_id: 'a1-test-1',
    test_name: 'Goethe A1 Test 1',
    paper_level: 'A1',
    batch_name: 'Morning A1',
    starts_at: '2026-12-29T09:00:00Z',
    attempts: [],
  };

  const result = buildUnattemptedResult(session, 'Vidhi Parekh');

  assert.equal(result.id, null);
  assert.equal(result.attempt_id, null);
  assert.equal(result.student_name, 'Vidhi Parekh');
  assert.equal(result.status, 'absent');
  assert.equal(result.attempt_status, 'absent');
  assert.equal(result.mode, 'exam');
  assert.equal(result.paper_id, 'a1-test-1');
  assert.equal(result.paper_name, 'Goethe A1 Test 1');
  assert.equal(result.paper_level, 'A1');
  assert.equal(result.batch_name, 'Morning A1');
  assert.equal(result.session_starts_at, '2026-12-29T09:00:00Z');
  assert.equal(result.started_at, null);
  assert.equal(result.submitted_at, null);
  assert.deepEqual(result.responses_json, {});
  assert.equal(result.objective_score, null);
  assert.equal(result.writing_score, null);
  assert.equal(result.warning_count, 0);
});

test('loadResultDetail returns an unattempted result when student has no attempts', async () => {
  const session = {
    id: 'sess-2',
    test_id: 'a2-test-3',
    test_name: 'A2 Practice Test 3',
    batch_name: 'Evening A2',
    starts_at: '2026-12-30T10:00:00Z',
    attempts: [],
  };

  const result = await loadResultDetail(session, null, { studentName: 'Aarav Shah' });

  assert.equal(result.id, null);
  assert.equal(result.status, 'absent');
  assert.equal(result.student_name, 'Aarav Shah');
  assert.equal(result.paper_id, 'a2-test-3');
  assert.deepEqual(result.responses_json, {});
});
