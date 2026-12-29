import { Router } from 'express';
import { requireAuth, requireApproved, requireRole } from '../../../core/middleware/authMiddleware.js';
import users from '../../users/index.js';
import batches from '../../batches/index.js';
import categories from '../../categories/index.js';
import { uploadMiddleware, uploadTestPackage } from '../../library/controllers/upload.controller.js';

const router = Router();
router.use(requireAuth, requireApproved, requireRole('admin'));
router.use(users, batches, categories);
router.post('/upload-test', uploadMiddleware, uploadTestPackage);

export default router;
