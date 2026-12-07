import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/authMiddleware.js';
import {
  listUsers,
  createUser,
  updateUserStatus,
  updateUserRole,
} from './adminUsers.controller.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/users', listUsers);
router.post('/users', createUser);
router.patch('/users/:id/status', updateUserStatus);
router.patch('/users/:id/role', updateUserRole);

export default router;
