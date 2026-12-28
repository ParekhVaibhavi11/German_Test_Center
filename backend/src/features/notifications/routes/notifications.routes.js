import { Router } from 'express';
import { requireAuth, requireApproved, requireRole } from '../../../core/middleware/authMiddleware.js';
import { validate } from '../../../core/middleware/validate.js';
import * as controller from '../controllers/notifications.controller.js';
import { createNotificationSchema, notificationIdParamSchema } from '../schemas/notifications.schema.js';

const router = Router();

router.use(requireAuth, requireApproved);

router.get('/', controller.list);
router.post('/', requireRole('admin', 'teacher'), validate(createNotificationSchema), controller.create);
router.post('/read-all', controller.markAllRead);
router.post('/dismiss-all', controller.dismissAll);
router.post('/:id/read', validate(notificationIdParamSchema), controller.markOneRead);
router.post('/:id/dismiss', validate(notificationIdParamSchema), controller.dismissOne);
router.post('/:id/confirm', validate(notificationIdParamSchema), controller.confirmOne);
router.delete('/:id', requireRole('admin', 'teacher'), validate(notificationIdParamSchema), controller.remove);

export default router;
