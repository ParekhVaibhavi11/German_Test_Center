import { z } from 'zod';

export const listTeacherStudentsSchema = {
  query: z.object({
    batchId: z.coerce.number().int().positive('Invalid batchId').optional(),
  }),
};
