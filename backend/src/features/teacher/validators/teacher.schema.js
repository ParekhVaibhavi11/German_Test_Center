import { z } from 'zod';

export const listTeacherStudentsSchema = {
  query: z.object({
    batchId: z.coerce.number().int().positive('Invalid batchId').optional(),
    search: z.string().trim().optional(),
    q: z.string().trim().optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    pageSize: z.coerce.number().int().min(1).max(100).optional(),
  }),
};

export const createTeacherStudentSchema = {
  body: z.object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters'),
    email: z.string().trim().email('Valid email address is required'),
    username: z
      .string()
      .trim()
      .regex(/^[a-zA-Z0-9._-]{2,}$/, 'Username must be at least 2 characters (letters, numbers, ., _, -)')
      .optional()
      .or(z.literal('')),
    mobile: z
      .string()
      .trim()
      .regex(/^\d{10}$/, 'Mobile number must be exactly 10 digits')
      .optional()
      .or(z.literal('')),
    qualification: z.string().trim().max(255).optional().or(z.literal('')),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    courseLevel: z.enum(['A1', 'A2', 'B1']).optional().or(z.literal('')),
    batchId: z.coerce.number().int().positive('Assigned batch is required'),
  }),
};

export const studentIdParamSchema = {
  params: z.object({
    id: z.coerce.number().int().positive('Invalid student id'),
  }),
};

export const updateTeacherStudentSchema = {
  params: studentIdParamSchema.params,
  body: z.object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters'),
    username: z
      .string()
      .trim()
      .regex(/^[a-zA-Z0-9._-]{2,}$/, 'Username must be at least 2 characters (letters, numbers, ., _, -)'),
    email: z.string().trim().email('Valid email address is required'),
    mobile: z
      .string()
      .trim()
      .regex(/^\d{10}$/, 'Mobile number must be exactly 10 digits')
      .optional()
      .or(z.literal('')),
    qualification: z.string().trim().max(255).optional().or(z.literal('')),
    address: z.string().trim().max(500).optional().or(z.literal('')),
    courseLevel: z.enum(['A1', 'A2', 'B1']).optional().or(z.literal('')).nullable(),
    status: z.enum(['pending', 'approved', 'rejected']).optional(),
    batchIds: z.array(z.coerce.number().int().positive()).optional(),
  }),
};

export const updateTeacherStudentStatusSchema = {
  params: studentIdParamSchema.params,
  body: z.object({
    status: z.enum(['approved', 'rejected']),
  }),
};
