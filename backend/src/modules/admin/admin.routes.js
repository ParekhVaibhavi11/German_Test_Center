import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/authMiddleware.js';
import {
  listUsers,
  createUser,
  updateUser,
  updateUserStatus,
  updateUserRole,
} from './adminUsers.controller.js';
import {
  listBatches,
  createBatch,
  updateBatch,
  addBatchMember,
  removeBatchMember,
} from './adminBatches.controller.js';
import {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  assignCategoryTests,
} from './adminCategories.controller.js';
import { uploadMiddleware, uploadTestPackage } from './adminUpload.controller.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/users', listUsers);
router.post('/users', createUser);
router.patch('/users/:id', updateUser);
router.patch('/users/:id/status', updateUserStatus);
router.patch('/users/:id/role', updateUserRole);

router.get('/batches', listBatches);
router.post('/batches', createBatch);
router.patch('/batches/:id', updateBatch);
router.post('/batches/:id/members', addBatchMember);
router.delete('/batches/:id/members/:userId', removeBatchMember);

router.get('/categories', listCategories);
router.post('/categories', createCategory);
router.patch('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);
router.put('/categories/:id/tests', assignCategoryTests);

router.post('/upload-test', uploadMiddleware, uploadTestPackage);

export default router;
