import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { TESTS_ROOT } from './features/library/services/packageUtils.js';
import { pool } from './core/config/db.js';
import { runMigrations } from '../../database/migrate.js';

try {
  await fs.mkdir(TESTS_ROOT, { recursive: true });
  const probe = path.join(TESTS_ROOT, `.write-check-${crypto.randomUUID()}`);
  await fs.writeFile(probe, '', { flag: 'wx', mode: 0o600 });
  await fs.unlink(probe);
  await runMigrations(pool);
  await import('./server.js');
} catch (error) {
  console.error(
    'Startup failed. Check database migrations and runtime write access to TESTS_ROOT.',
    error
  );
  process.exitCode = 1;
  await pool.end();
}
