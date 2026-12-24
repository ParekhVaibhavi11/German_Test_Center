import { z } from 'zod';

export const createNotificationSchema = z.object({
  body: z.object({
    title: z.string().trim().min(2, 'Title is required').max(160),
    message: z.string().trim().min(2, 'Message is required').max(2000),
    targetRole: z.enum(['student', 'teacher', 'all']),
  }),
});

export const notificationIdParamSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
});
