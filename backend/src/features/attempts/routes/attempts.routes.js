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
} from '../validators/attempts.schema.js';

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
router.get('/history', validate({ query: historyQuerySchema }), controller.getHistory);
router.get('/analysis', validate({ query: analysisQuerySchema }), controller.getAnalysis);
router.get('/exam-trend', validate({ query: analysisQuerySchema }), controller.getExamTrend);
router.get(
  '/review/queue',
  requireRole('teacher', 'admin'),
  controller.getReviewQueue
);
router.get(
  '/:attemptId',
  validate({ params: attemptIdParamSchema }),
  controller.getAttempt
);
router.post(
  '/:attemptId/warning',
  validate({ params: attemptIdParamSchema, body: recordWarningSchema }),
  controller.recordWarning
);
router.patch(
  '/:attemptId/grade-writing',
  requireRole('teacher', 'admin'),
  validate({ params: attemptIdParamSchema, body: gradeWritingSchema }),
  controller.gradeWriting
);
router.patch(
  '/:attemptId/grade-speaking',
  requireRole('teacher', 'admin'),
  validate({ params: attemptIdParamSchema, body: gradeSpeakingSchema }),
  controller.gradeSpeaking
);
router.get(
  '/:attemptId/revision',
  requireRole('student'),
  validate({ params: attemptIdParamSchema }),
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
