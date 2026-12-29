import { z } from 'zod';

export const createNotificationSchema = z.object({
  body: z.object({
    title: z.string().trim().min(2, 'Title is required').max(160),
    message: z.string().trim().min(2, 'Message is required').max(2000),
    targetRole: z.enum(['student', 'teacher', 'all']),
    severity: z.enum(['info', 'warning', 'critical', 'success']).optional().default('info'),
    category: z.string().trim().max(40).optional().nullable(),
    requiresConfirmation: z.boolean().optional().default(false),
  }),
});

export const notificationIdParamSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
});
