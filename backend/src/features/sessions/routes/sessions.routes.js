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
} from '../validators/sessions.schema.js';

const router = Router();

router.use(requireAuth, requireApproved);

router.get(
  '/batches',
  requireRole('admin', 'teacher'),
  validate({ query: listBatchesQuerySchema }),
  controller.listBatches
);

router.get(
  '/batches/:batchId',
  requireRole('admin', 'teacher'),
  validate({ params: batchIdParamSchema, query: listSessionsQuerySchema }),
  controller.getBatchSessions
);

router.post(
  '/',
  requireRole('admin', 'teacher'),
  validate({ body: createSessionSchema }),
  controller.createSession
);

router.patch(
  '/:sessionId/cancel',
  requireRole('admin', 'teacher'),
  validate({ params: sessionIdParamSchema }),
  controller.cancelSession
);

router.patch(
  '/:sessionId',
  requireRole('admin', 'teacher'),
  validate({ params: sessionIdParamSchema, body: updateSessionSchema }),
  controller.updateSession
);

router.delete(
  '/:sessionId',
  requireRole('admin', 'teacher'),
  validate({ params: sessionIdParamSchema }),
  controller.deleteSession
);

router.get(
  '/:sessionId/participants',
  requireRole('admin', 'teacher'),
  validate({ params: sessionIdParamSchema }),
  controller.getSessionParticipants
);

router.get(
  '/:sessionId/participants/:studentId/result',
  requireRole('admin', 'teacher'),
  validate({ params: sessionStudentParamSchema }),
  controller.getParticipantResult
);

router.get(
  '/student/assigned',
  requireRole('student'),
  controller.listStudentSessions
);

export default router;
