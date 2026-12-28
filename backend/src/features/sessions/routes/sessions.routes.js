import { Router } from 'express';
import { requireApproved, requireAuth, requireRole } from '../../../core/middleware/authMiddleware.js';
import { validate } from '../../../core/middleware/validate.js';
import * as controller from '../controllers/sessions.controller.js';
import {
  batchIdParamSchema,
  createSessionSchema,
  listBatchesQuerySchema,
  listSessionsQuerySchema,
  sessionIdParamSchema,
  sessionStudentParamSchema,
  updateSessionSchema,
} from '../schemas/sessions.schema.js';

const router = Router();

router.use(requireAuth, requireApproved);

router.get(
  '/batches',
  requireRole('admin', 'teacher'),
  validate(listBatchesQuerySchema, 'query'),
  controller.listBatches
);

router.get(
  '/batches/:batchId',
  requireRole('admin', 'teacher'),
  validate(batchIdParamSchema, 'params'),
  validate(listSessionsQuerySchema, 'query'),
  controller.getBatchSessions
);

router.post(
  '/',
  requireRole('admin', 'teacher'),
  validate(createSessionSchema, 'body'),
  controller.createSession
);

router.patch(
  '/:sessionId/cancel',
  requireRole('admin', 'teacher'),
  validate(sessionIdParamSchema, 'params'),
  controller.cancelSession
);

router.patch(
  '/:sessionId',
  requireRole('admin', 'teacher'),
  validate(sessionIdParamSchema, 'params'),
  validate(updateSessionSchema, 'body'),
  controller.updateSession
);

router.delete(
  '/:sessionId',
  requireRole('admin', 'teacher'),
  validate(sessionIdParamSchema, 'params'),
  controller.deleteSession
);

router.get(
  '/:sessionId/participants',
  requireRole('admin', 'teacher'),
  validate(sessionIdParamSchema, 'params'),
  controller.getSessionParticipants
);

router.get(
  '/:sessionId/participants/:studentId/result',
  requireRole('admin', 'teacher'),
  validate(sessionStudentParamSchema, 'params'),
  controller.getParticipantResult
);

router.get(
  '/student/assigned',
  requireRole('student'),
  controller.listStudentSessions
);

export default router;
