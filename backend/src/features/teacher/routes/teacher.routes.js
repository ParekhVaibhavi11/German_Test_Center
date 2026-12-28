import { Router } from 'express';
import { requireAuth, requireApproved, requireRole } from '../../../core/middleware/authMiddleware.js';
import { validate } from '../../../core/middleware/validate.js';
import {
  createTeacherStudent,
  listTeacherBatches,
  listTeacherStudents,
} from '../controllers/teacher.controller.js';
import { createTeacherStudentSchema, listTeacherStudentsSchema } from '../schemas/teacher.schema.js';

const router = Router();

router.use(requireAuth, requireApproved, requireRole('teacher'));

router.get('/batches', listTeacherBatches);
router.get('/students', validate(listTeacherStudentsSchema), listTeacherStudents);
router.post('/students', validate(createTeacherStudentSchema), createTeacherStudent);

export default router;
