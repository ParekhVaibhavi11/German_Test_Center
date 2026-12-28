import { Router } from 'express';
import { requireApproved, requireAuth, requireRole } from '../../../core/middleware/authMiddleware.js';
import { validate } from '../../../core/middleware/validate.js';
import * as controller from '../controllers/attempts.controller.js';
import {
  analysisQuerySchema,
  attemptIdParamSchema,
  gradeWritingSchema,
  gradeSpeakingSchema,
  historyQuerySchema,
  recordWarningSchema,
  revealRevisionSchema,
  saveRevisionSchema,
  startAttemptSchema,
  submitModuleSchema,
} from '../schemas/attempts.schema.js';

const router = Router();

router.use(requireAuth, requireApproved);

router.post('/start', validate({ body: startAttemptSchema }), controller.startAttempt);
router.post(
  '/:attemptId/submit-module',
  validate({ params: attemptIdParamSchema, body: submitModuleSchema }),
  controller.submitModule
);
router.get('/my', requireRole('student'), controller.listMyAttempts);
router.get('/:attemptId/paper', validate({ params: attemptIdParamSchema }), controller.getAttemptPaper);
router.get('/all', requireRole('admin', 'teacher'), controller.listAllAttempts);
router.get('/history', validate(historyQuerySchema, 'query'), controller.getHistory);
router.get('/analysis', validate(analysisQuerySchema, 'query'), controller.getAnalysis);
router.get('/exam-trend', validate(analysisQuerySchema, 'query'), controller.getExamTrend);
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
router.patch(
  '/:attemptId/grade-speaking',
  requireRole('teacher', 'admin'),
  validate(attemptIdParamSchema, 'params'),
  validate(gradeSpeakingSchema, 'body'),
  controller.gradeSpeaking
);
router.get(
  '/:attemptId/revision',
  requireRole('student'),
  validate(attemptIdParamSchema, 'params'),
  controller.getRevision
);
router.post(
  '/:attemptId/revision/reveal',
  requireRole('student'),
  validate({ params: attemptIdParamSchema, body: revealRevisionSchema }),
  controller.revealRevision
);
router.put(
  '/:attemptId/revision',
  requireRole('student'),
  validate({ params: attemptIdParamSchema, body: saveRevisionSchema }),
  controller.saveRevision
);

export default router;
