import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/authMiddleware.js';
import { listStudentCourses } from './student.controller.js';

const router = Router();

router.use(requireAuth, requireRole('student'));

router.get('/courses', listStudentCourses);

export default router;
