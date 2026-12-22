import { z } from 'zod';

export const attemptIdParamSchema = z.object({
  attemptId: z.coerce.number().int().positive(),
});

export const startAttemptSchema = z.object({
  paperId: z.string().trim().min(1, 'paperId is required').max(120),
  sessionId: z.coerce.number().int().positive().nullable().optional(),
  mode: z.enum(['exam', 'practice']).default('exam'),
});

export const submitModuleSchema = z.object({
  module: z.enum(['listening', 'reading', 'grammar', 'writing']),
  responses: z.record(z.any()).default({}),
  score: z.coerce.number().min(0).optional(),
  maxScore: z.coerce.number().min(0).optional(),
  isFinal: z.boolean().default(false),
});

export const gradeWritingSchema = z.object({
  writingScore: z.coerce.number().min(0).max(100),
  writingMax: z.coerce.number().min(1).max(100).optional(),
  writingFeedback: z.string().trim().max(2000).optional().or(z.literal('')),
});

export const recordWarningSchema = z.object({
  reason: z.enum(['fullscreen_exit', 'tab_switch', 'leave_attempt']),
});
