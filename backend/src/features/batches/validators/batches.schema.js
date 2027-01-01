import { z } from 'zod';

const levelString = z
  .string()
  .trim()
  .min(1, 'Course level is required')
  .max(20, 'Course level too long')
  .transform((v) => v.toUpperCase());

const timeString = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, 'Time must be in HH:MM format');

const dayEnum = z.enum(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);

export const listBatchesQuerySchema = {
  query: z.object({
    search: z.string().trim().optional().default(''),
    branchId: z.coerce.number().int().positive().optional(),
    level: z.string().trim().optional().default(''),
    status: z.enum(['all', 'active', 'archived']).optional().default('all'),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(10),
  }),
};

export const batchIdParamSchema = {
  params: z.object({
    id: z.coerce.number().int().positive('Invalid batch ID'),
  }),
};

const optionalSchedule = z
  .object({
    daysOfWeek: z.array(dayEnum).min(1),
    startTime: timeString,
    endTime: timeString,
  })
  .refine((d) => d.endTime > d.startTime, {
    message: 'End time must be after start time',
    path: ['endTime'],
  })
  .optional();

export const createBatchSchema = {
  body: z.object({
    name: z.string().trim().min(2, 'Batch name must be at least 2 characters').max(120),
    branchId: z.coerce.number().int().positive('Branch is required'),
    levels: z.array(levelString).min(1, 'Select at least one course level'),
    capacity: z.union([z.coerce.number().int().positive(), z.literal(''), z.null()]).optional(),
    description: z.string().trim().max(500).optional().default(''),
    timing: z.string().trim().max(120).optional().default(''),
    schedule: optionalSchedule,
  }),
};

export const updateBatchSchema = {
  params: batchIdParamSchema.params,
  body: z.object({
    name: z.string().trim().min(2).max(120).optional(),
    branchId: z.coerce.number().int().positive().optional(),
    levels: z.array(levelString).min(1, 'At least one course level is required').optional(),
    capacity: z.union([z.coerce.number().int().positive(), z.literal(''), z.null()]).optional(),
    description: z.string().trim().max(500).optional(),
    timing: z.string().trim().max(120).optional().nullable(),
    is_active: z.boolean().optional(),
    status: z.enum(['active', 'archived']).optional(),
    schedule: optionalSchedule,
  }),
};

export const updateCoursesSchema = {
  params: batchIdParamSchema.params,
  body: z.object({
    levels: z.array(levelString).min(1, 'Select at least one course level'),
  }),
};

export const createScheduleSchema = {
  params: batchIdParamSchema.params,
  body: z
    .object({
      level: levelString,
      daysOfWeek: z.array(dayEnum).min(1, 'Select at least one day'),
      startTime: timeString,
      endTime: timeString,
      overrideConflict: z.boolean().optional().default(false),
      reason: z.string().trim().max(400).optional().default(''),
    })
    .refine((d) => d.endTime > d.startTime, {
      message: 'End time must be after start time',
      path: ['endTime'],
    }),
};

export const deleteScheduleSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
    scheduleId: z.coerce.number().int().positive(),
  }),
};

export const assignMemberSchema = {
  params: batchIdParamSchema.params,
  body: z.object({
    userId: z.coerce.number().int().positive('User is required'),
    memberRole: z.enum(['student', 'teacher']).optional(),
    levels: z.array(levelString).optional(),
    overrideConflict: z.boolean().optional().default(false),
    coursePriority: z.enum(['student', 'batch']).optional(),
    removeConflictingBatchIds: z.array(z.coerce.number().int().positive()).optional().default([]),
    reason: z.string().trim().max(400).optional().default(''),
  }),
};

export const bulkAssignSchema = {
  params: batchIdParamSchema.params,
  body: z.object({
    memberRole: z.enum(['student', 'teacher']),
    userIds: z.array(z.coerce.number().int().positive()).min(1, 'Select at least one user'),
    levels: z.array(levelString).min(1, 'Select at least one course level'),
    overrideConflict: z.boolean().optional().default(false),
    coursePriority: z.enum(['student', 'batch']).optional(),
    reason: z.string().trim().max(400).optional().default(''),
  }),
};

export const updateMemberCoursesSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
    userId: z.coerce.number().int().positive(),
  }),
  body: z.object({
    levels: z.array(levelString).min(1, 'Select at least one course level'),
  }),
};

export const removeMemberSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
    userId: z.coerce.number().int().positive(),
  }),
  query: z.object({
    reason: z.string().trim().max(400).optional().default(''),
  }),
};
