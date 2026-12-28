import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {
  runControlledSeed,
  upsertAndPublishInTransaction,
} from '../src/features/library/services/seedService.js';

function makeMockPool(categories = []) {
  return {
    async query(sql) {
      if (sql.includes('FROM test_categories')) {
        return { rows: categories };
      }
      throw new Error(`Unexpected pool.query in dry-run test: ${sql}`);
    },
    async connect() {
      throw new Error('pool.connect should not be called during dry-run');
    },
  };
}

async function createTempPackage(t, folderName, { config, readingQ, readingA }) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'cbt-seed-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const pkgDir = path.join(root, folderName);
  await mkdir(path.join(pkgDir, 'reading'), { recursive: true });
  await writeFile(path.join(root, 'index.json'), JSON.stringify([{ id: folderName, name: folderName }]));
  await writeFile(path.join(pkgDir, 'config.json'), JSON.stringify(config));
  await writeFile(path.join(pkgDir, 'reading/questions.json'), JSON.stringify(readingQ));
  await writeFile(path.join(pkgDir, 'reading/answers.json'), JSON.stringify(readingA));
  return root;
}

test('dry-run requires explicit level and categorySlug (no name inference)', async (t) => {
  const root = await createTempPackage(t, 'B1 Unit Test 99', {
    config: { schemaVersion: 1, id: 'B1 Unit Test 99', testId: 'B1 Unit Test 99', sections: ['reading'], durations: { reading: 20 } },
    readingQ: { durationMinutes: 20, sections: [{ blocks: [{ type: 'textInput', q: 1, prompt: 'Q1' }] }] },
    readingA: { answers: { 1: 'Hallo' } },
  });

  const pool = makeMockPool([
    { id: 15, level: 'B1', name: 'Unit Test', slug: 'b1-unit-test' },
  ]);

  const report = await runControlledSeed(pool, { sourceRoot: root, dryRun: true });
  assert.equal(report.summary.total, 1);
  assert.equal(report.summary.passed, 0);
  assert.equal(report.summary.failed, 1);
  assert.match(report.results[0].errors.join(' | '), /Explicit level/);
  assert.match(report.results[0].errors.join(' | '), /Explicit categorySlug/);
});

test('dry-run validates explicit B1 package without touching DB', async (t) => {
  const root = await createTempPackage(t, 'B1 Unit Test 99', {
    config: {
      schemaVersion: 1,
      id: 'B1 Unit Test 99',
      testId: 'B1 Unit Test 99',
      paperId: 'b1-unit-test-99',
      level: 'B1',
      categorySlug: 'b1-unit-test',
      sections: ['reading'],
      durations: { reading: 20 },
    },
    readingQ: { durationMinutes: 20, sections: [{ blocks: [{ type: 'textInput', q: 1, prompt: 'Q1' }] }] },
    readingA: { answers: { 1: 'Hallo' } },
  });

  const pool = makeMockPool([
    { id: 15, level: 'B1', name: 'Unit Test', slug: 'b1-unit-test' },
  ]);

  const report = await runControlledSeed(pool, { sourceRoot: root, dryRun: true });
  assert.equal(report.summary.total, 1);
  assert.equal(report.summary.passed, 1);
  assert.equal(report.summary.failed, 0);
  assert.equal(report.results[0].action, 'dry_run_valid');
  assert.equal(report.results[0].level, 'B1');
  assert.equal(report.results[0].categorySlug, 'b1-unit-test');
  assert.match(report.results[0].packageHash, /^[0-9a-f]{64}$/);
});

test('upsertAndPublishInTransaction skips unchanged hash and versions changed published papers', async () => {
  const queries = [];
  const makeClient = (existingRow) => ({
    async query(sql, params) {
      queries.push({ sql, params });
      if (sql.includes('FROM test_papers')) {
        if (sql.includes('MAX(content_version)')) return { rows: [{ max_ver: existingRow?.content_version || 0 }] };
        if (sql.includes('SELECT 1 FROM test_papers WHERE id = $1')) return { rowCount: 0, rows: [] };
        return { rows: existingRow ? [existingRow] : [] };
      }
      return { rows: [] };
    },
  });

  const skipOutcome = await upsertAndPublishInTransaction(
    makeClient({
      id: 'b1-unit-test-99',
      paper_uid: 'b1-unit-test-99',
      content_version: 1,
      status: 'published',
      package_hash: 'a'.repeat(64),
      level: 'B1',
      category_id: 15,
      name: 'B1 Unit Test 99',
    }),
    {
      canonicalId: 'b1-unit-test-99',
      paperUid: 'b1-unit-test-99',
      title: 'B1 Unit Test 99',
      level: 'B1',
      categoryId: 15,
      packageHash: 'a'.repeat(64),
      validationReport: { passed: true, errors: [] },
      sourceMetadata: {},
      publish: true,
    }
  );
  assert.equal(skipOutcome.action, 'skipped');

  queries.length = 0;
  const verOutcome = await upsertAndPublishInTransaction(
    makeClient({
      id: 'b1-unit-test-99',
      paper_uid: 'b1-unit-test-99',
      content_version: 1,
      status: 'published',
      package_hash: 'a'.repeat(64),
      level: 'B1',
      category_id: 15,
      name: 'B1 Unit Test 99',
    }),
    {
      canonicalId: 'b1-unit-test-99',
      paperUid: 'b1-unit-test-99',
      title: 'B1 Unit Test 99',
      level: 'B1',
      categoryId: 15,
      packageHash: 'b'.repeat(64),
      validationReport: { passed: true, errors: [] },
      sourceMetadata: {},
      publish: true,
    }
  );
  assert.equal(verOutcome.action, 'versioned');
  assert.equal(verOutcome.contentVersion, 2);
  assert.equal(verOutcome.paperId, 'b1-unit-test-99-v2');
  assert.equal(verOutcome.status, 'published');
  assert.ok(queries.some((q) => q.sql.includes("SET status = 'archived'")));
  assert.ok(queries.some((q) => q.sql.includes('INSERT INTO test_papers')));
});
