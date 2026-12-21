import { z } from 'zod';

const emailField = z.string().trim().email('Valid email is required');
const otpField = z.string().trim().regex(/^\d{6}$/, 'OTP must be a 6-digit code');

export const signupSchema = {
  body: z.object({
    username: z.string().trim().min(2, 'Username is required'),
    name: z.string().trim().min(1, 'Full name is required'),
    email: emailField,
    mobile: z.string().trim().optional().nullable(),
    qualification: z.string().trim().optional().nullable(),
    password: z.string().min(6, 'Password must be at least 6 characters'),
  }),
};

export const verifyOtpSchema = {
  body: z.object({
    email: emailField,
    otp: otpField,
    purpose: z.enum(['email_verification', 'password_reset']).optional().default('email_verification'),
  }),
};

export const resendOtpSchema = {
  body: z.object({
    email: emailField,
    purpose: z.enum(['email_verification', 'password_reset']).optional().default('email_verification'),
  }),
};

export const loginSchema = {
  body: z.object({
    identifier: z.string().trim().min(1, 'Email/Username is required'),
    password: z.string().min(1, 'Password is required'),
  }),
};

export const forgotPasswordSchema = {
  body: z.object({
    email: emailField,
  }),
};

export const resetPasswordSchema = {
  body: z.object({
    email: emailField,
    otp: otpField,
    newPassword: z.string().min(6, 'New password must be at least 6 characters'),
  }),
};
