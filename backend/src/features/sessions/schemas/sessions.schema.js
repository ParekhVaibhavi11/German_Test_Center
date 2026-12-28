import { z } from 'zod';

export const batchIdParamSchema = z.object({
  batchId: z.coerce.number().int().positive(),
});

export const sessionIdParamSchema = z.object({
  sessionId: z.coerce.number().int().positive(),
});

export const sessionStudentParamSchema = z.object({
  sessionId: z.coerce.number().int().positive(),
  studentId: z.coerce.number().int().positive(),
});

export const createSessionSchema = z.object({
  batchId: z.coerce.number().int().positive(),
  paperId: z.string().trim().min(1, 'Please select or upload a test paper').max(120),
  title: z.string().trim().max(200).optional().or(z.literal('')),
  startTime: z.string().refine((v) => !Number.isNaN(Date.parse(v)), {
    message: 'Valid start date/time is required',
  }),
  durationMinutes: z.coerce.number().int().min(5).max(480),
  moduleDurations: z
    .record(
      z.enum(['listening', 'reading', 'grammar', 'writing']),
      z.coerce.number().int().min(1).max(240)
    )
    .optional(),
});

export const updateSessionSchema = z.object({
  paperId: z.string().trim().min(1, 'Please select or upload a test paper').max(120).optional(),
  title: z.string().trim().max(200).optional().or(z.literal('')),
  startTime: z.string().refine((v) => !Number.isNaN(Date.parse(v)), {
    message: 'Valid start date/time is required',
  }),
  durationMinutes: z.coerce.number().int().min(5).max(480),
  moduleDurations: z
    .record(
      z.enum(['listening', 'reading', 'grammar', 'writing']),
      z.coerce.number().int().min(1).max(240)
    )
    .optional(),
});

export const listBatchesQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  q: z.string().trim().max(120).optional(),
  branch: z.string().trim().max(120).optional(),
  level: z.string().trim().max(20).optional(),
  status: z.enum(['all', 'active', 'archived']).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
});

export const listSessionsQuerySchema = z.object({
  status: z.enum(['all', 'upcoming', 'open', 'ended', 'cancelled']).optional(),
  search: z.string().trim().max(120).optional(),
  q: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
});
