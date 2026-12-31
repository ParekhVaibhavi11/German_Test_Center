import { Router } from 'express';
import { requireAuth, requireApproved, requireRole } from '../../../core/middleware/authMiddleware.js';
import { validate } from '../../../core/middleware/validate.js';
import {
  listTeacherBatches,
  listTeacherStudents,
  updateTeacherStudent,
  updateTeacherStudentStatus,
} from '../controllers/teacher.controller.js';
import {
  listTeacherStudentsSchema,
  updateTeacherStudentSchema,
  updateTeacherStudentStatusSchema,
} from '../validators/teacher.schema.js';

const router = Router();

router.use(requireAuth, requireApproved, requireRole('teacher'));

router.get('/batches', listTeacherBatches);
router.get('/students', validate(listTeacherStudentsSchema), listTeacherStudents);
router.patch('/students/:id', validate(updateTeacherStudentSchema), updateTeacherStudent);
router.patch(
  '/students/:id/status',
  validate(updateTeacherStudentStatusSchema),
  updateTeacherStudentStatus
);

export default router;
