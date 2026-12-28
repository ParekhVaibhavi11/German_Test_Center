import { createRequire } from 'node:module';
const bcrypt = createRequire(new URL('../backend/package.json', import.meta.url))('bcryptjs');
import { pool } from '../backend/src/core/config/db.js';

// Explicit credentials only. Existing accounts are never promoted or overwritten.
try {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const name = process.env.ADMIN_NAME?.trim();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !email.includes('@') || !name || !password || password.length < 12) {
    throw new Error('Set ADMIN_EMAIL, ADMIN_NAME and ADMIN_PASSWORD (at least 12 characters).');
  }
  const hash = await bcrypt.hash(password, 12);
  const { rowCount } = await pool.query(
    `INSERT INTO users (name, email, password_hash, role, status, is_verified)
     VALUES ($1, $2, $3, 'admin', 'approved', TRUE)
     ON CONFLICT (email) DO NOTHING`,
    [name, email, hash]
  );
  console.log(rowCount ? 'Administrator created.' : 'Email already exists; account unchanged.');
} catch (error) {
  console.error('Administrator setup failed:', error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
