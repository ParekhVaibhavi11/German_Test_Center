import { Router } from 'express';
import { validate } from '../../../core/middleware/validate.js';
import {
  assignCategoryTestsSchema,
  categoryIdParamSchema,
  createCategorySchema,
  updateCategorySchema,
} from '../validators/categories.schema.js';
import {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  assignCategoryTests,
} from '../controllers/categories.controller.js';

const router = Router();

router.get('/categories', listCategories);
router.post('/categories', validate({ body: createCategorySchema }), createCategory);
router.patch(
  '/categories/:id',
  validate({ params: categoryIdParamSchema, body: updateCategorySchema }),
  updateCategory
);
router.delete('/categories/:id', validate({ params: categoryIdParamSchema }), deleteCategory);
router.put(
  '/categories/:id/tests',
  validate({ params: categoryIdParamSchema, body: assignCategoryTestsSchema }),
  assignCategoryTests
);

export default router;
