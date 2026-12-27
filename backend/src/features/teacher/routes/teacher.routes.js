import { Router } from 'express';
import { requireAuth, requireApproved, requireRole } from '../../../core/middleware/authMiddleware.js';
import { validate } from '../../../core/middleware/validate.js';
import { listTeacherBatches, listTeacherStudents } from '../controllers/teacher.controller.js';
import { listTeacherStudentsSchema } from '../schemas/teacher.schema.js';

const router = Router();

router.use(requireAuth, requireApproved, requireRole('teacher'));

router.get('/batches', listTeacherBatches);
router.get('/students', validate(listTeacherStudentsSchema), listTeacherStudents);

export default router;
