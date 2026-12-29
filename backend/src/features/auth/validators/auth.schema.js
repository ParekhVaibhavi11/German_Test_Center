import { z } from 'zod';

const emailField = z.string().trim().email('Valid email is required');
const otpField = z.string().trim().regex(/^\d{6}$/, 'OTP must be a 6-digit code');

export const signupSchema = {
  body: z.object({
    username: z
      .string()
      .trim()
      .min(2, 'Username must be at least 2 characters')
      .regex(/^[a-zA-Z0-9._-]+$/, 'Username can only contain letters, numbers, dots, underscores, and hyphens'),
    name: z.string().trim().min(2, 'Full name is required'),
    email: emailField,
    mobile: z.string().trim().regex(/^\d{10}$/, 'Mobile number must be exactly 10 digits'),
    qualification: z.string().trim().optional().nullable(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Password must include at least 1 uppercase letter')
      .regex(/[a-z]/, 'Password must include at least 1 lowercase letter')
      .regex(/\d/, 'Password must include at least 1 number'),
  }),
};

export const completeSignupSchema = {
  body: z.object({
    signupToken: z.string().min(10, 'Signup session expired. Please submit signup again.'),
    otp: otpField,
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

export const updateProfileSchema = {
  body: z.object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
    username: z
      .string()
      .trim()
      .min(2, 'Username must be at least 2 characters')
      .max(80)
      .regex(/^[a-zA-Z0-9._-]+$/, 'Username can only contain letters, numbers, dots, underscores, and hyphens'),
    email: emailField.optional(),
    mobile: z
      .string()
      .trim()
      .regex(/^\d{10}$/, 'Phone number must be exactly 10 digits')
      .optional()
      .or(z.literal(''))
      .nullable(),
    qualification: z.string().trim().max(120).optional().nullable(),
    address: z.string().trim().max(500).optional().nullable(),
    subject: z.string().trim().max(150).optional().nullable(),
  }),
};

export const changePasswordSchema = {
  body: z
    .object({
      currentPassword: z.string().min(1, 'Current password is required'),
      newPassword: z.string().min(6, 'New password must be at least 6 characters').max(128),
      confirmPassword: z.string().min(1, 'Please confirm your new password'),
    })
    .refine((d) => d.newPassword === d.confirmPassword, {
      message: 'New password and confirmation do not match',
      path: ['confirmPassword'],
    })
    .refine((d) => d.newPassword !== d.currentPassword, {
      message: 'New password must be different from current password',
      path: ['newPassword'],
    }),
};
