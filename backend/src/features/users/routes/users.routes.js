import { Router } from 'express';
import multer from 'multer';
import { validate } from '../../../core/middleware/validate.js';
import {
  updateUserRoleSchema,
  updateUserStatusSchema,
  userIdParamSchema,
} from '../validators/users.schema.js';
import {
  listUsers,
  createUser,
  parseUsersFile,
  bulkCreateUsers,
  updateUser,
  updateUserStatus,
  updateUserRole,
  bulkUserAction,
} from '../controllers/users.controller.js';

const router = Router();
const sheetUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

router.get('/users', listUsers);
router.post('/users', createUser);
router.post('/users/parse-file', sheetUpload.single('file'), parseUsersFile);
router.post('/users/bulk', bulkCreateUsers);
router.post('/users/bulk-action', bulkUserAction);
router.patch('/users/:id', validate({ params: userIdParamSchema }), updateUser);
router.patch(
  '/users/:id/status',
  validate({ params: userIdParamSchema, body: updateUserStatusSchema }),
  updateUserStatus
);
router.patch(
  '/users/:id/role',
  validate({ params: userIdParamSchema, body: updateUserRoleSchema }),
  updateUserRole
);

export default router;
