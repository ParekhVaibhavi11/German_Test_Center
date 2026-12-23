import { z } from 'zod';

export const batchFormSchema = z.object({
  name: z.string().trim().min(2, 'Batch name must be at least 2 characters').max(120),
  branchId: z.coerce.number().int().positive('Please select a branch'),
  levels: z.array(z.string().trim().min(1)).min(1, 'Select at least one course level'),
  capacity: z
    .union([z.coerce.number().int().positive('Capacity must be positive'), z.literal(''), z.null()])
    .optional(),
  timing: z.string().trim().max(120).optional().default(''),
  description: z.string().trim().max(500).optional().default(''),
});

export const scheduleSlotSchema = z
  .object({
    level: z.string().trim().min(1, 'Course level is required'),
    daysOfWeek: z.array(z.string()).min(1, 'Select at least one day'),
    startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Valid start time required'),
    endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Valid end time required'),
  })
  .refine((d) => d.endTime > d.startTime, {
    message: 'End time must be after start time',
    path: ['endTime'],
  });
