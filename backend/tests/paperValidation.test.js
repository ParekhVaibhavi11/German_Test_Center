import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { validatePackage } from '../src/features/library/services/packageUtils.js';

async function fixture(t) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'cbt-paper-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const put = (name, data) => writeFile(path.join(dir, name), JSON.stringify(data));
  for (const module of ['grammar', 'reading']) await mkdir(path.join(dir, module));
  await put('config.json', {
    id: 'old-id', testId: 'sample', sections: ['reading'], durations: { reading: 20 },
  });
  await put('grammar/questions.json', { sections: [] });
  await put('reading/questions.json', { durationMinutes: 20, sections: [{ blocks: [
    { type: 'exampleChoice', answer: 'a' },
    { type: 'sentenceGaps', sentences: [{ segments: [{ q: 1 }, { text: ' ist ' }, { q: 2 }] }] },
  ] }] });
  await put('reading/answers.json', { answers: { 1: 'Es', 2: 'warm' } });
  return { put, validate: () => validatePackage(dir, 'sample') };
}

test('staged paper uses the catalog alias and counts declared nested slots only', async t => {
  const { validate } = await fixture(t);
  assert.deepEqual(await validate(), {
    passed: true, errors: [], modules: { reading: { present: true, count: 2 } },
  });
});

test('publication rejects empty, missing and orphan answer keys', async t => {
  const { put, validate } = await fixture(t);
  await put('reading/answers.json', { answers: { 1: '', 3: 'bad' } });
  const result = await validate();
  assert.equal(result.passed, false);
  assert.match(result.errors.join(), /empty answer/);
  assert.match(result.errors.join(), /no matching question/);
  assert.match(result.errors.join(), /no answer-key entry/);
});

test('publication rejects unknown blocks, mismatched minutes and missing images', async t => {
  const { put, validate } = await fixture(t);
  await put('reading/questions.json', { durationMinutes: 10,
    sections: [{ image: 'missing.jpg', blocks: [{ type: 'unknown', q: 1 }] }] });
  const result = await validate();
  assert.equal(result.passed, false);
  assert.match(result.errors.join(), /unsupported block/);
  assert.match(result.errors.join(), /duration disagree/);
  assert.match(result.errors.join(), /missing asset/);
});
