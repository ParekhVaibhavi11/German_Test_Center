import { Router } from 'express';
import { requireApproved, requireAuth, requireRole } from '../../middleware/authMiddleware.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './attempts.controller.js';
import {
  analysisQuerySchema,
  attemptIdParamSchema,
  gradeWritingSchema,
  historyQuerySchema,
  recordWarningSchema,
  startAttemptSchema,
  submitModuleSchema,
} from './attempts.schema.js';

const router = Router();

router.use(requireAuth, requireApproved);

router.post('/start', validate(startAttemptSchema, 'body'), controller.startAttempt);
router.post(
  '/:attemptId/submit-module',
  validate(attemptIdParamSchema, 'params'),
  validate(submitModuleSchema, 'body'),
  controller.submitModule
);
router.get('/my', requireRole('student'), controller.listMyAttempts);
router.get('/all', requireRole('admin', 'teacher'), controller.listAllAttempts);
router.get('/history', validate(historyQuerySchema, 'query'), controller.getHistory);
router.get('/analysis', validate(analysisQuerySchema, 'query'), controller.getAnalysis);
router.get('/dashboard-stats', controller.getDashboardStats);
router.get(
  '/review/queue',
  requireRole('teacher', 'admin'),
  controller.getReviewQueue
);
router.get(
  '/:attemptId',
  validate(attemptIdParamSchema, 'params'),
  controller.getAttempt
);
router.post(
  '/:attemptId/warning',
  validate(attemptIdParamSchema, 'params'),
  validate(recordWarningSchema, 'body'),
  controller.recordWarning
);
router.patch(
  '/:attemptId/grade-writing',
  requireRole('teacher', 'admin'),
  validate(attemptIdParamSchema, 'params'),
  validate(gradeWritingSchema, 'body'),
  controller.gradeWriting
);

export default router;
