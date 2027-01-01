import { z } from 'zod';

const roleEnum = z.enum(['admin', 'teacher', 'student']);

export const createNotificationSchema = z.object({
  body: z
    .object({
      title: z.string().trim().min(2, 'Title is required').max(160),
      message: z.string().trim().min(2, 'Message is required').max(2000),
      targetRole: z.enum(['student', 'teacher', 'all']).optional(),
      targetRoles: z.array(roleEnum).min(1, 'Select at least one audience role').optional(),
      targetBatchIds: z.array(z.coerce.number().int().positive()).optional().nullable(),
      severity: z.enum(['info', 'warning', 'critical', 'success']).optional().default('info'),
      category: z.string().trim().max(40).optional().nullable(),
      requiresConfirmation: z.boolean().optional().default(false),
      expiresAt: z
        .string()
        .trim()
        .refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid expiry date')
        .refine((val) => Date.parse(val) > Date.now(), 'Expiry date must be in the future')
        .optional()
        .nullable(),
    })
    .refine((data) => Boolean(data.targetRoles?.length || data.targetRole), {
      message: 'Select at least one audience role',
      path: ['targetRoles'],
    }),
});

export const notificationIdParamSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
});

export const dismissAllSchema = z.object({
  body: z
    .object({
      scope: z.enum(['me', 'students', 'all']).optional().default('me'),
    })
    .optional()
    .default({ scope: 'me' }),
});
