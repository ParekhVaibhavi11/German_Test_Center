import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const pg = createRequire(new URL('../../package.json', import.meta.url))('pg');
import { runMigrations } from '../../db/migrate.js';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

// Creates and drops only its uniquely named database, never the configured app DB.
if (!process.env.MIGRATION_TEST_URL) throw new Error('Set MIGRATION_TEST_URL to a disposable PostgreSQL server with CREATE DATABASE permission.');
const database = `cbt_migration_${process.pid}_${Date.now()}`;
const admin = new pg.Pool({ connectionString: process.env.MIGRATION_TEST_URL });
const url = new URL(process.env.MIGRATION_TEST_URL);
url.pathname = '/' + database;
const pool = new pg.Pool({ connectionString: url.toString() });
const fixture = await fs.mkdtemp(path.join(os.tmpdir(), 'cbt-migration-'));
let created = false;
try {
  await admin.query(`CREATE DATABASE "${database}"`);
  created = true;
  await Promise.all([runMigrations(pool), runMigrations(pool)]);
  const before = (await pool.query('SELECT filename FROM schema_migrations ORDER BY filename')).rows;
  const files = (await fs.readdir(new URL('../../db/migrations/', import.meta.url))).filter(name => name.endsWith('.sql')).sort();
  assert.deepEqual(before.map(row => row.filename), files);
  await pool.query('SELECT attempt_id, bundle FROM attempt_papers LIMIT 0');
  await pool.query("INSERT INTO users (name,email,password_hash) VALUES ('Retained fixture','retained@example.invalid','fixture')");
  await runMigrations(pool);
  assert.deepEqual((await pool.query('SELECT filename FROM schema_migrations ORDER BY filename')).rows, before);
  assert.equal((await pool.query('SELECT COUNT(*)::int AS count FROM users')).rows[0].count, 1);
  await fs.writeFile(path.join(fixture, '999_rollback.sql'), 'CREATE TABLE rollback_probe (id integer); SELECT missing_migration_function();');
  await assert.rejects(runMigrations(pool, fixture));
  assert.equal((await pool.query("SELECT to_regclass('rollback_probe') AS probe")).rows[0].probe, null);
  assert.equal((await pool.query("SELECT 1 FROM schema_migrations WHERE filename='999_rollback.sql'")).rowCount, 0);
  await fs.writeFile(path.join(fixture, '999_rollback.sql'), 'CREATE TABLE rollback_probe (id integer);');
  await runMigrations(pool, fixture);
  const runAdmin = (password) => promisify(execFile)(process.execPath,
    [fileURLToPath(new URL('./seedAdmin.js', import.meta.url))], {
      env: { ...process.env, DATABASE_URL: url.toString(), ADMIN_EMAIL: 'setup@example.invalid', ADMIN_NAME: 'Setup fixture', ADMIN_PASSWORD: password },
    });
  await runAdmin('fixture-only-password-123');
  const original = (await pool.query("SELECT * FROM users WHERE email='setup@example.invalid'")).rows[0];
  assert.equal(original.role, 'admin');
  assert.equal(original.status, 'approved');
  await runAdmin('different-fixture-password-456');
  assert.deepEqual((await pool.query("SELECT * FROM users WHERE email='setup@example.invalid'")).rows[0], original);
  await assert.rejects(runAdmin('short'));
  console.log('PASS: admin setup, existing account preserved and invalid password rejected.');
  console.log(`PASS: ${files.length} migrations, concurrent runners, repeat run, retained data, rollback and retry.`);
} finally {
  await pool.end();
  if (created) await admin.query(`DROP DATABASE "${database}"`);
  await admin.end();
  await fs.rm(fixture, { recursive: true, force: true });
}
