import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/authMiddleware.js';
import { validate } from '../../middleware/validate.js';
import { listTeacherBatches, listTeacherStudents } from './teacher.controller.js';
import { listTeacherStudentsSchema } from './teacher.schema.js';

const router = Router();

router.use(requireAuth, requireRole('teacher'));

router.get('/batches', listTeacherBatches);
router.get('/students', validate(listTeacherStudentsSchema), listTeacherStudents);

export default router;
