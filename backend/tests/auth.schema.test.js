import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  loginSchema,
  resetPasswordSchema,
  signupSchema,
  verifyOtpSchema,
} from '../src/features/auth/schemas/auth.schema.js';

describe('auth schemas', () => {
  it('accepts valid signup payload', () => {
    const result = signupSchema.body.safeParse({
      username: 'anna_m',
      name: 'Anna Mueller',
      email: 'anna@example.com',
      password: 'Password123',
      mobile: '9876543210',
      qualification: 'B1',
    });
    assert.equal(result.success, true);
  });

  it('rejects invalid email, non-10-digit phone, and weak password on signup', () => {
    const result = signupSchema.body.safeParse({
      username: 'a',
      name: '',
      email: 'not-an-email',
      mobile: '12345',
      password: '123',
    });
    assert.equal(result.success, false);
    assert.ok(result.error.issues.length >= 4);
  });

  it('accepts identifier + password on login', () => {
    const result = loginSchema.body.safeParse({
      identifier: 'student1',
      password: 'secret',
    });
    assert.equal(result.success, true);
  });

  it('rejects non-6-digit OTP', () => {
    const result = verifyOtpSchema.body.safeParse({
      email: 'anna@example.com',
      otp: '12ab',
    });
    assert.equal(result.success, false);
  });

  it('accepts valid resetPassword payload', () => {
    const result = resetPasswordSchema.body.safeParse({
      email: 'anna@example.com',
      otp: '123456',
      newPassword: 'newpassword123',
    });
    assert.equal(result.success, true);
  });
});
