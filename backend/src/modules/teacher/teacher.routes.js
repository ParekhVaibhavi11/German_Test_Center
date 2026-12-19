import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/authMiddleware.js';
import { listTeacherBatches, listTeacherStudents } from './teacher.controller.js';

const router = Router();

router.use(requireAuth, requireRole('teacher'));

router.get('/batches', listTeacherBatches);
router.get('/students', listTeacherStudents);

export default router;
