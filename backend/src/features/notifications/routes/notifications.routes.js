import { Router } from 'express';
import { requireAuth, requireApproved, requireRole } from '../../../core/middleware/authMiddleware.js';
import { validate } from '../../../core/middleware/validate.js';
import * as controller from '../controllers/notifications.controller.js';
import { createNotificationSchema, notificationIdParamSchema } from '../schemas/notifications.schema.js';

const router = Router();

router.use(requireAuth, requireApproved);

router.get('/', controller.list);
router.post('/', requireRole('admin'), validate(createNotificationSchema), controller.create);
router.post('/read-all', controller.markAllRead);
router.post('/:id/read', validate(notificationIdParamSchema), controller.markOneRead);
router.delete('/:id', requireRole('admin'), validate(notificationIdParamSchema), controller.remove);

export default router;
