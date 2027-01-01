import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { withTransaction } from '../../../core/config/db.js';
import { env } from '../../../core/config/env.js';
import { sendOtpEmail } from '../../../core/integrations/emailService.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../../../core/errors/AppError.js';
import {
  createOtpToken,
  createStudentUser,
  findLatestActiveOtp,
  findUserByEmail,
  findUserByEmailOrUsername,
  findUserByIdWithHash,
  findUserIdByEmailOrUsername,
  findUserProfileById,
  isUsernameOrEmailTaken,
  markOtpUsed,
  markUserVerified,
  updateUserPassword,
  updateUserProfileById,
} from '../repositories/auth.repository.js';

function generateSixDigitOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

function toPublicUser(user) {
  return {
    id: user.id,
    username: user.username,
    name: user.name,
    email: user.email,
    mobile: user.mobile,
    qualification: user.qualification,
    role: user.role,
    status: user.status,
    is_verified: user.is_verified,
  };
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

  await createOtpToken({ userId: user.id, purpose, otpHash, expiresAt });
  return sendOtpEmail({ to: user.email, name: user.name, otp, purpose });
}

export async function requestSignupOtp({ username, name, email, mobile, qualification, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedUsername = username.trim().toLowerCase();

  const existing = await findUserIdByEmailOrUsername(normalizedEmail, normalizedUsername);
  if (existing) {
    throw new ConflictError('Email or username already registered');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const otp = generateSixDigitOtp();
  const otpHash = await bcrypt.hash(otp, 10);

  const signupToken = jwt.sign(
    {
      kind: 'signup_otp',
      username: normalizedUsername,
      name: name.trim(),
      email: normalizedEmail,
      mobile: mobile || null,
      qualification: qualification || null,
      passwordHash,
      otpHash,
    },
    env.jwtSecret,
    { expiresIn: '10m' }
  );

  const emailResult = await sendOtpEmail({
    to: normalizedEmail,
    name: name.trim(),
    otp,
    purpose: 'email_verification',
  });

  return {
    message: 'Verification OTP sent to your email.',
    email: normalizedEmail,
    signupToken,
    ...(emailResult?.devOtp ? { devOtp: emailResult.devOtp } : {}),
  };
}

export async function completeSignupWithOtp({ signupToken, otp }) {
  let payload;
  try {
    payload = jwt.verify(signupToken, env.jwtSecret);
  } catch {
    throw new BadRequestError('Verification session expired. Please sign up again.');
  }
  if (payload?.kind !== 'signup_otp') {
    throw new BadRequestError('Invalid verification session.');
  }

  const valid = await bcrypt.compare(String(otp).trim(), payload.otpHash);
  if (!valid) {
    throw new BadRequestError('Invalid 6-digit OTP');
  }

  const existing = await findUserIdByEmailOrUsername(payload.email, payload.username);
  if (existing) {
    throw new ConflictError('Email or username already registered');
  }

  const user = await createStudentUser({
    username: payload.username,
    name: payload.name,
    email: payload.email,
    mobile: payload.mobile,
    qualification: payload.qualification,
    passwordHash: payload.passwordHash,
  });

  return {
    message: 'Email verified. Account created and pending admin approval.',
    token: signToken(user),
    user,
  };
}

export async function signupUser({ username, name, email, mobile, qualification, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedUsername = username.trim().toLowerCase();

  const existing = await findUserIdByEmailOrUsername(normalizedEmail, normalizedUsername);
  if (existing) {
    throw new ConflictError('Email or username already registered');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await createStudentUser({
    username: normalizedUsername,
    name: name.trim(),
    email: normalizedEmail,
    mobile,
    qualification,
    passwordHash,
  });

  return {
    message: 'Account created. Pending admin approval.',
    token: signToken(user),
    user,
  };
}

export async function verifyUserOtp({ email, otp, purpose = 'email_verification' }) {
  const user = await findUserByEmail(email.trim().toLowerCase());
  if (!user) {
    throw new NotFoundError('User not found');
  }

  const tokenRow = await findLatestActiveOtp(user.id, purpose);
  if (!tokenRow) {
    throw new BadRequestError('OTP expired or not found');
  }

  const valid = await bcrypt.compare(String(otp).trim(), tokenRow.otp_hash);
  if (!valid) {
    throw new BadRequestError('Invalid 6-digit OTP');
  }

  await withTransaction(async (client) => {
    await markOtpUsed(tokenRow.id, client);
    if (purpose === 'email_verification') {
      await markUserVerified(user.id, client);
    }
  });

  if (purpose === 'email_verification') {
    user.is_verified = true;
  }

  return {
    message: 'Verification successful',
    token: signToken(user),
    user: toPublicUser(user),
  };
}

export async function resendUserOtp({ email, purpose = 'email_verification' }) {
  const user = await findUserByEmail(email.trim().toLowerCase());
  if (!user) {
    throw new NotFoundError('User not found');
  }

  await createAndSendOtp(user, purpose);
  return { message: 'A new 6-digit OTP has been sent to your email.' };
}

export async function loginUser({ identifier, password }) {
  const user = await findUserByEmailOrUsername(identifier.trim().toLowerCase());
  if (!user) {
    throw new UnauthorizedError('Invalid credentials');
  }

  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) {
    throw new UnauthorizedError('Invalid credentials');
  }

  if (user.status === 'approved' && (user.role === 'teacher' || user.role === 'admin')) {
    await createAndSendOtp(user, 'email_verification');
    return {
      needsVerification: true,
      email: user.email,
      role: user.role,
      error: '6-digit OTP sent to your email.',
    };
  }

  return {
    needsVerification: false,
    token: signToken(user),
    user: toPublicUser(user),
  };
}

export async function requestPasswordReset({ email }) {
  const user = await findUserByEmail(email.trim().toLowerCase());
  if (user) {
    await createAndSendOtp(user, 'password_reset');
  }
  return { message: 'If that email exists, a 6-digit reset OTP has been sent.' };
}

export async function resetUserPassword({ email, otp, newPassword }) {
  const user = await findUserByEmail(email.trim().toLowerCase());
  if (!user) {
    throw new NotFoundError('User not found');
  }

  const tokenRow = await findLatestActiveOtp(user.id, 'password_reset');
  if (!tokenRow) {
    throw new BadRequestError('OTP expired or not found');
  }

  const valid = await bcrypt.compare(String(otp).trim(), tokenRow.otp_hash);
  if (!valid) {
    throw new BadRequestError('Invalid 6-digit OTP');
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await withTransaction(async (client) => {
    await markOtpUsed(tokenRow.id, client);
    await updateUserPassword(user.id, passwordHash, client);
  });

  return { message: 'Password reset successful. You can now log in.' };
}

export async function getUserProfile(userId) {
  const user = await findUserProfileById(userId);
  if (!user) {
    throw new NotFoundError('User not found');
  }
  return { user };
}

export async function updateUserProfile(reqUser, payload) {
  const current = await findUserProfileById(reqUser.id);
  if (!current) {
    throw new NotFoundError('User not found');
  }

  const nextEmail = payload.email ? payload.email.trim().toLowerCase() : current.email;
  if (reqUser.role !== 'admin' && nextEmail !== String(current.email).toLowerCase()) {
    throw new ForbiddenError('Only administrators can change their registered email address');
  }

  const cleanUsername = payload.username.trim();
  const conflict = await isUsernameOrEmailTaken({
    userId: reqUser.id,
    username: cleanUsername,
    email: nextEmail,
  });
  if (conflict) {
    if (String(conflict.username || '').toLowerCase() === cleanUsername.toLowerCase()) {
      throw new ConflictError('Username is already taken');
    }
    throw new ConflictError('Email address is already in use');
  }

  const updated = await updateUserProfileById(reqUser.id, {
    name: payload.name.trim(),
    username: cleanUsername,
    email: nextEmail,
    mobile: payload.mobile ? payload.mobile.trim() : null,
    qualification: payload.qualification ? payload.qualification.trim() : null,
    address: payload.address ? payload.address.trim() : null,
    subject: payload.subject ? payload.subject.trim() : null,
  });

  return {
    user: { ...updated, batches: current.batches || [] },
    message: 'Profile updated successfully',
  };
}

export async function changeUserPassword(userId, { currentPassword, newPassword }) {
  const user = await findUserByIdWithHash(userId);
  if (!user) {
    throw new NotFoundError('User not found');
  }
  const matches = await bcrypt.compare(currentPassword, user.password_hash);
  if (!matches) {
    throw new BadRequestError('Current password is incorrect');
  }
  const passwordHash = await bcrypt.hash(newPassword, 10);
  await updateUserPassword(userId, passwordHash);
  return { message: 'Password updated successfully' };
}
