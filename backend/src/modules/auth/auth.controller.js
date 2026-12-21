import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../../config/db.js';
import { env } from '../../config/env.js';
import { sendOtpEmail } from '../../integrations/emailService.js';

function generateSixDigitOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

function signToken(user) {
  const expiresIn =
    user.role === 'admin' || user.role === 'teacher'
      ? env.jwtExpiresInStaff
      : env.jwtExpiresInStudent;

  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, status: user.status },
    env.jwtSecret,
    { expiresIn }
  );
}

async function createAndSendOtp(user, purpose) {
  const otp = generateSixDigitOtp();
  const otpHash = await bcrypt.hash(otp, 10);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await pool.query(
    `INSERT INTO otp_tokens (user_id, purpose, otp_hash, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [user.id, purpose, otpHash, expiresAt]
  );

  return sendOtpEmail({ to: user.email, name: user.name, otp, purpose });
}

export async function signup(req, res) {
  try {
    const { username, name, email, mobile, qualification, password } = req.body;
    if (!username || !name || !email || !password) {
      return res.status(400).json({ error: 'Username, full name, email, and password are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername = username.trim().toLowerCase();

    const existing = await pool.query(
      'SELECT id FROM users WHERE email = $1 OR username = $2',
      [normalizedEmail, normalizedUsername]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Email or username already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      `INSERT INTO users (username, name, email, mobile, qualification, password_hash, role, status, is_verified)
       VALUES ($1, $2, $3, $4, $5, $6, 'student', 'pending', TRUE)
       RETURNING id, username, name, email, mobile, qualification, role, status, is_verified`,
      [normalizedUsername, name.trim(), normalizedEmail, mobile || null, qualification || null, passwordHash]
    );

    const user = rows[0];
    const token = signToken(user);

    return res.status(201).json({
      message: 'Account created. Pending admin approval.',
      token,
      user,
    });
  } catch (err) {
    console.error('Signup error:', err);
    return res.status(500).json({ error: 'Failed to create account' });
  }
}

export async function verifyOtp(req, res) {
  try {
    const { email, otp, purpose = 'email_verification' } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ error: 'Email and 6-digit OTP are required' });
    }

    const { rows: userRows } = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email.trim().toLowerCase()]
    );
    if (userRows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    const user = userRows[0];

    const { rows: otpRows } = await pool.query(
      `SELECT * FROM otp_tokens
       WHERE user_id = $1 AND purpose = $2 AND used_at IS NULL AND expires_at > NOW()
       ORDER BY created_at DESC LIMIT 1`,
      [user.id, purpose]
    );

    if (otpRows.length === 0) {
      return res.status(400).json({ error: 'OTP expired or not found' });
    }

    const tokenRow = otpRows[0];
    const valid = await bcrypt.compare(String(otp).trim(), tokenRow.otp_hash);
    if (!valid) {
      return res.status(400).json({ error: 'Invalid 6-digit OTP' });
    }

    await pool.query('UPDATE otp_tokens SET used_at = NOW() WHERE id = $1', [tokenRow.id]);

    if (purpose === 'email_verification') {
      await pool.query('UPDATE users SET is_verified = TRUE, updated_at = NOW() WHERE id = $1', [user.id]);
      user.is_verified = true;
    }

    const token = signToken(user);
    return res.json({
      message: 'Verification successful',
      token,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        qualification: user.qualification,
        role: user.role,
        status: user.status,
        is_verified: user.is_verified,
      },
    });
  } catch (err) {
    console.error('Verify OTP error:', err);
    return res.status(500).json({ error: 'OTP verification failed' });
  }
}

export async function resendOtp(req, res) {
  try {
    const { email, purpose = 'email_verification' } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email.trim().toLowerCase()]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    await createAndSendOtp(rows[0], purpose);
    return res.json({ message: 'A new 6-digit OTP has been sent to your email.' });
  } catch (err) {
    console.error('Resend OTP error:', err);
    return res.status(500).json({ error: 'Failed to resend OTP' });
  }
}

export async function login(req, res) {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) {
      return res.status(400).json({ error: 'Email/Username and password are required' });
    }

    const key = identifier.trim().toLowerCase();
    const { rows } = await pool.query(
      'SELECT * FROM users WHERE email = $1 OR username = $1',
      [key]
    );
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = rows[0];
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Teacher & Admin require 6-digit OTP on login
    if (user.role === 'teacher' || user.role === 'admin') {
      await createAndSendOtp(user, 'email_verification');
      return res.status(403).json({
        error: '6-digit OTP sent to your email.',
        needsVerification: true,
        email: user.email,
      });
    }

    const token = signToken(user);
    return res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        qualification: user.qualification,
        role: user.role,
        status: user.status,
        is_verified: user.is_verified,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Login failed' });
  }
}

export async function forgotPassword(req, res) {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email.trim().toLowerCase()]);
    if (rows.length > 0) {
      await createAndSendOtp(rows[0], 'password_reset');
    }

    return res.json({ message: 'If that email exists, a 6-digit reset OTP has been sent.' });
  } catch (err) {
    console.error('Forgot password error:', err);
    return res.status(500).json({ error: 'Failed to process forgot password' });
  }
}

export async function resetPassword(req, res) {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) {
      return res.status(400).json({ error: 'Email, 6-digit OTP, and new password are required' });
    }

    const { rows: userRows } = await pool.query('SELECT * FROM users WHERE email = $1', [email.trim().toLowerCase()]);
    if (userRows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    const user = userRows[0];

    const { rows: otpRows } = await pool.query(
      `SELECT * FROM otp_tokens
       WHERE user_id = $1 AND purpose = 'password_reset' AND used_at IS NULL AND expires_at > NOW()
       ORDER BY created_at DESC LIMIT 1`,
      [user.id]
    );
    if (otpRows.length === 0) {
      return res.status(400).json({ error: 'OTP expired or not found' });
    }

    const valid = await bcrypt.compare(String(otp).trim(), otpRows[0].otp_hash);
    if (!valid) {
      return res.status(400).json({ error: 'Invalid 6-digit OTP' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE otp_tokens SET used_at = NOW() WHERE id = $1', [otpRows[0].id]);
    await pool.query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [passwordHash, user.id]);

    return res.json({ message: 'Password reset successful. You can now log in.' });
  } catch (err) {
    console.error('Reset password error:', err);
    return res.status(500).json({ error: 'Failed to reset password' });
  }
}

export async function getMe(req, res) {
  try {
    const { rows } = await pool.query(
      `SELECT id, username, name, email, mobile, qualification, role, status, is_verified, created_at
       FROM users WHERE id = $1`,
      [req.user.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.json({ user: rows[0] });
  } catch (err) {
    console.error('Get me error:', err);
    return res.status(500).json({ error: 'Failed to fetch profile' });
  }
}
