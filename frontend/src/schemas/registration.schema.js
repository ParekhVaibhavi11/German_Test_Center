import { z } from 'zod';

export const registrationSchema = z.object({
  name: z.string().trim().min(2, 'Candidate name is required'),
  email: z.string().trim().email('Enter a valid email address').or(z.literal('')).optional(),
  batch: z.string().trim().optional(),
});
