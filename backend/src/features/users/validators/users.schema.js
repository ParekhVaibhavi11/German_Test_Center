import { z } from 'zod';

export const userIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const updateUserStatusSchema = z.object({
  status: z.enum(['pending', 'approved', 'rejected']),
  role: z.enum(['student', 'teacher', 'admin']).nullable().optional(),
  courseLevel: z.union([z.enum(['A1', 'A2', 'B1']), z.literal('')]).nullable().optional(),
  courseLevels: z.array(z.enum(['A1', 'A2', 'B1'])).optional(),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(['student', 'teacher', 'admin']),
});
