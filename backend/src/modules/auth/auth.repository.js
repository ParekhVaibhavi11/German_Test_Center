import { pool } from '../../config/db.js';

function getDb(client) {
  return client || pool;
}

export async function findUserIdByEmailOrUsername(email, username, client) {
  const { rows } = await getDb(client).query(
    'SELECT id FROM users WHERE email = $1 OR username = $2',
    [email, username]
  );
  return rows[0] || null;
}

export async function findUserByEmail(email, client) {
  const { rows } = await getDb(client).query(
    'SELECT * FROM users WHERE email = $1',
    [email]
  );
  return rows[0] || null;
}

export async function findUserByEmailOrUsername(identifier, client) {
  const { rows } = await getDb(client).query(
    'SELECT * FROM users WHERE email = $1 OR username = $1',
    [identifier]
  );
  return rows[0] || null;
}

export async function findUserProfileById(id, client) {
  const { rows } = await getDb(client).query(
    `SELECT id, username, name, email, mobile, qualification, role, status, is_verified, created_at
     FROM users WHERE id = $1`,
    [id]
  );
  return rows[0] || null;
}

export async function createStudentUser(data, client) {
  const { rows } = await getDb(client).query(
    `INSERT INTO users (username, name, email, mobile, qualification, password_hash, role, status, is_verified)
     VALUES ($1, $2, $3, $4, $5, $6, 'student', 'pending', TRUE)
     RETURNING id, username, name, email, mobile, qualification, role, status, is_verified`,
    [
      data.username,
      data.name,
      data.email,
      data.mobile || null,
      data.qualification || null,
      data.passwordHash,
    ]
  );
  return rows[0];
}

export async function createOtpToken({ userId, purpose, otpHash, expiresAt }, client) {
  await getDb(client).query(
    `INSERT INTO otp_tokens (user_id, purpose, otp_hash, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [userId, purpose, otpHash, expiresAt]
  );
}

export async function findLatestActiveOtp(userId, purpose, client) {
  const { rows } = await getDb(client).query(
    `SELECT * FROM otp_tokens
     WHERE user_id = $1 AND purpose = $2 AND used_at IS NULL AND expires_at > NOW()
     ORDER BY created_at DESC LIMIT 1`,
    [userId, purpose]
  );
  return rows[0] || null;
}

export async function markOtpUsed(otpId, client) {
  await getDb(client).query(
    'UPDATE otp_tokens SET used_at = NOW() WHERE id = $1',
    [otpId]
  );
}

export async function markUserVerified(userId, client) {
  await getDb(client).query(
    'UPDATE users SET is_verified = TRUE, updated_at = NOW() WHERE id = $1',
    [userId]
  );
}

export async function updateUserPassword(userId, passwordHash, client) {
  await getDb(client).query(
    'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
    [passwordHash, userId]
  );
}
