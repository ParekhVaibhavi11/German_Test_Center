import { Router } from 'express';
import multer from 'multer';
import { requireAuth, requireApproved, requireRole } from '../../../core/middleware/authMiddleware.js';
import {
  listUsers,
  createUser,
  parseUsersFile,
  bulkCreateUsers,
  updateUser,
  updateUserStatus,
  updateUserRole,
  bulkUserAction,
} from '../../users/controllers/users.controller.js';
import { validate } from '../../../core/middleware/validate.js';
import {
  addBatchMember,
  bulkAssignMembers,
  createBatch,
  createSchedule,
  deleteSchedule,
  getBatch,
  listBatches,
  listBranches,
  listCourseLevels,
  removeBatchMember,
  updateBatch,
  updateCourses,
  updateMemberCourses,
} from '../../batches/controllers/batches.controller.js';
import {
  assignMemberSchema,
  batchIdParamSchema,
  bulkAssignSchema,
  createBatchSchema,
  createScheduleSchema,
  deleteScheduleSchema,
  listBatchesQuerySchema,
  removeMemberSchema,
  updateBatchSchema,
  updateCoursesSchema,
  updateMemberCoursesSchema,
} from '../../batches/schemas/batches.schema.js';
import {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  assignCategoryTests,
} from '../../categories/controllers/categories.controller.js';
import { uploadMiddleware, uploadTestPackage } from '../../library/controllers/upload.controller.js';

const router = Router();
const sheetUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

router.use(requireAuth, requireApproved, requireRole('admin'));

router.get('/users', listUsers);
router.post('/users', createUser);
router.post('/users/parse-file', sheetUpload.single('file'), parseUsersFile);
router.post('/users/bulk', bulkCreateUsers);
router.post('/users/bulk-action', bulkUserAction);
router.patch('/users/:id', updateUser);
router.patch('/users/:id/status', updateUserStatus);
router.patch('/users/:id/role', updateUserRole);

router.get('/branches', listBranches);
router.get('/courses/levels', listCourseLevels);

router.get('/batches', validate(listBatchesQuerySchema), listBatches);
router.get('/batches/:id', validate(batchIdParamSchema), getBatch);
router.post('/batches', validate(createBatchSchema), createBatch);
router.patch('/batches/:id', validate(updateBatchSchema), updateBatch);
router.put('/batches/:id/courses', validate(updateCoursesSchema), updateCourses);
router.post('/batches/:id/schedules', validate(createScheduleSchema), createSchedule);
router.delete('/batches/:id/schedules/:scheduleId', validate(deleteScheduleSchema), deleteSchedule);
router.post('/batches/:id/members', validate(assignMemberSchema), addBatchMember);
router.post('/batches/:id/members/bulk', validate(bulkAssignSchema), bulkAssignMembers);
router.patch('/batches/:id/members/:userId/courses', validate(updateMemberCoursesSchema), updateMemberCourses);
router.delete('/batches/:id/members/:userId', validate(removeMemberSchema), removeBatchMember);

router.get('/categories', listCategories);
router.post('/categories', createCategory);
router.patch('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);
router.put('/categories/:id/tests', assignCategoryTests);

router.post('/upload-test', uploadMiddleware, uploadTestPackage);

export default router;
