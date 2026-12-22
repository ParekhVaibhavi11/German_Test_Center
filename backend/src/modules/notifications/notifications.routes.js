import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/authMiddleware.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './notifications.controller.js';
import { createNotificationSchema, notificationIdParamSchema } from './notifications.schema.js';

const router = Router();

router.use(requireAuth);

router.get('/', controller.list);
router.post('/', requireRole('admin'), validate(createNotificationSchema), controller.create);
router.post('/read-all', controller.markAllRead);
router.post('/:id/read', validate(notificationIdParamSchema), controller.markOneRead);
router.delete('/:id', requireRole('admin'), validate(notificationIdParamSchema), controller.remove);

export default router;
