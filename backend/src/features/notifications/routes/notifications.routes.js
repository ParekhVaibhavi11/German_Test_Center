import { Router } from 'express';
import { requireAuth, requireApproved, requireRole } from '../../../core/middleware/authMiddleware.js';
import { validate } from '../../../core/middleware/validate.js';
import * as controller from '../controllers/notifications.controller.js';
import { createNotificationSchema, notificationIdParamSchema } from '../validators/notifications.schema.js';

const router = Router();

router.use(requireAuth, requireApproved);

router.get('/', controller.list);
router.post('/', requireRole('admin', 'teacher'), validate({ body: createNotificationSchema.shape.body }), controller.create);
router.post('/read-all', controller.markAllRead);
router.post('/dismiss-all', controller.dismissAll);
router.post('/:id/read', validate({ params: notificationIdParamSchema.shape.params }), controller.markOneRead);
router.post('/:id/dismiss', validate({ params: notificationIdParamSchema.shape.params }), controller.dismissOne);
router.post('/:id/confirm', validate({ params: notificationIdParamSchema.shape.params }), controller.confirmOne);
router.delete('/:id', requireRole('admin', 'teacher'), validate({ params: notificationIdParamSchema.shape.params }), controller.remove);

export default router;
