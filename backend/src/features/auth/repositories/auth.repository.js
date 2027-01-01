import { pool } from '../../../core/config/db.js';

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
    `SELECT id, username, name, email, mobile, qualification, address, subject, role, course_level, course_levels, status, is_verified, created_at
     FROM users WHERE id = $1`,
    [id]
  );
  const user = rows[0] || null;
  if (!user) return null;

  const isAdmin = user.role === 'admin';
  const batchSql = isAdmin
    ? `SELECT
         b.id,
         b.name,
         b.level,
         b.timing,
         b.is_active,
         'admin' AS member_role,
         (
           SELECT STRING_AGG(u2.name, ', ' ORDER BY u2.name)
           FROM batch_members bm2
           INNER JOIN users u2 ON u2.id = bm2.user_id
           WHERE bm2.batch_id = b.id AND bm2.member_role = 'teacher'
         ) AS teachers,
         (
           SELECT COUNT(*)::int
           FROM batch_members bm3
           WHERE bm3.batch_id = b.id AND bm3.member_role = 'student'
         ) AS student_count
       FROM batches b
       ORDER BY b.name ASC`
    : `SELECT
         b.id,
         b.name,
         b.level,
         b.timing,
         b.is_active,
         bm.member_role,
         (
           SELECT STRING_AGG(u2.name, ', ' ORDER BY u2.name)
           FROM batch_members bm2
           INNER JOIN users u2 ON u2.id = bm2.user_id
           WHERE bm2.batch_id = b.id AND bm2.member_role = 'teacher'
         ) AS teachers,
         (
           SELECT COUNT(*)::int
           FROM batch_members bm3
           WHERE bm3.batch_id = b.id AND bm3.member_role = 'student'
         ) AS student_count
       FROM batch_members bm
       INNER JOIN batches b ON b.id = bm.batch_id
       WHERE bm.user_id = $1
       ORDER BY b.name ASC`;

  const { rows: batches } = await getDb(client).query(batchSql, isAdmin ? [] : [id]);
  return { ...user, batches };
}

export async function findUserByIdWithHash(id, client) {
  const { rows } = await getDb(client).query(
    `SELECT id, email, username, role, password_hash FROM users WHERE id = $1`,
    [id]
  );
  return rows[0] || null;
}

export async function isUsernameOrEmailTaken({ userId, username, email }, client) {
  const { rows } = await getDb(client).query(
    `SELECT id, username, email FROM users
     WHERE id <> $1 AND (LOWER(username) = LOWER($2) OR LOWER(email) = LOWER($3))
     LIMIT 1`,
    [userId, username, email]
  );
  return rows[0] || null;
}

export async function updateUserProfileById(userId, data, client) {
  const { rows } = await getDb(client).query(
    `UPDATE users
     SET
       name = $2,
       username = $3,
       email = $4,
       mobile = $5,
       qualification = $6,
       address = $7,
       subject = $8,
       updated_at = NOW()
     WHERE id = $1
     RETURNING id, username, name, email, mobile, qualification, address, subject, role, status, is_verified, created_at`,
    [
      userId,
      data.name,
      data.username,
      data.email,
      data.mobile || null,
      data.qualification || null,
      data.address || null,
      data.subject || null,
    ]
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
