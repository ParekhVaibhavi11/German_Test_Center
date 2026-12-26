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
  questionMarks: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(60),
        label: z.string().trim().max(160).optional(),
        score: z.coerce.number().min(0).max(100),
        maxScore: z.coerce.number().min(0).max(100),
      })
    )
    .optional(),
});

export const recordWarningSchema = z.object({
  reason: z.enum(['fullscreen_exit', 'tab_switch', 'leave_attempt']),
});

export const historyQuerySchema = z.object({
  batchId: z.coerce.number().int().positive().optional(),
  studentId: z.coerce.number().int().positive().optional(),
  mode: z.enum(['all', 'practice', 'exam']).default('all'),
  month: z.string().regex(/^\d{4}-\d{2}$/).optional(),
  search: z.string().trim().max(120).optional(),
});

export const analysisQuerySchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/).optional(),
  batchId: z.coerce.number().int().positive().optional(),
  studentId: z.coerce.number().int().positive().optional(),
});

export const revealRevisionSchema = z.object({
  module: z.enum(['listening', 'reading', 'grammar']),
  questionId: z.string().trim().min(1, 'questionId is required').max(80),
});

export const saveRevisionSchema = z.object({
  module: z.enum(['listening', 'reading', 'grammar']),
  responses: z.record(z.any()).default({}),
  revisedScore: z.coerce.number().min(0).optional(),
  revisedMax: z.coerce.number().min(0).optional(),
});

export const gradeSpeakingSchema = z.object({
  speakingScore: z.coerce.number().min(0),
  speakingMax: z.coerce.number().positive().default(25),
  speakingFeedback: z.string().max(4000).optional().default(''),
});
