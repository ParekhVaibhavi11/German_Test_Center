import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const signupSchema = z.object({
  username: z
    .string()
    .trim()
    .min(2, 'Username must be at least 2 characters')
    .regex(/^[a-zA-Z0-9._-]+$/, 'Username can only contain letters, numbers, dots, underscores, and hyphens'),
  name: z.string().trim().min(2, 'Full name must be at least 2 characters'),
  email: z.string().trim().email('Enter a valid email address'),
  mobile: z.string().trim().regex(/^\d{10}$/, 'Mobile number must be exactly 10 digits'),
  qualification: z.string().trim().optional(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must include at least 1 uppercase letter')
    .regex(/[a-z]/, 'Password must include at least 1 lowercase letter')
    .regex(/\d/, 'Password must include at least 1 number'),
});

export const otpSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  otp: z.string().trim().min(4, 'Enter the verification code'),
});
