import { Router } from 'express';
import { requireAuth, requireRole } from '../../../core/middleware/authMiddleware.js';
import { listStudentCourses } from '../controllers/student.controller.js';

const router = Router();

router.use(requireAuth, requireRole('student'));

router.get('/courses', listStudentCourses);

export default router;
