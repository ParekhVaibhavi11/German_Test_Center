import { z } from 'zod';

export const categoryIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const createCategorySchema = z.object({
  level: z.string().trim().min(1, 'Level and category name are required'),
  name: z.string().trim().min(1, 'Level and category name are required'),
});

export const updateCategorySchema = z.object({
  name: z.string().trim().min(1).optional(),
  level: z.string().trim().min(1).optional(),
});

export const assignCategoryTestsSchema = z.object({
  testIds: z.array(z.string().trim().min(1)).default([]),
});
