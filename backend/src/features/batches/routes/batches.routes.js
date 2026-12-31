import { Router } from 'express';
import { validate } from '../../../core/middleware/validate.js';
import {
  addBatchMember,
  bulkAssignMembers,
  createBatch,
  createSchedule,
  deleteBatch,
  deleteSchedule,
  getBatch,
  listBatches,
  listBranches,
  listCourseLevels,
  removeBatchMember,
  updateBatch,
  updateCourses,
  updateMemberCourses,
} from '../controllers/batches.controller.js';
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
} from '../validators/batches.schema.js';

const router = Router();

router.get('/branches', listBranches);
router.get('/courses/levels', listCourseLevels);
router.get('/batches', validate(listBatchesQuerySchema), listBatches);
router.get('/batches/:id', validate(batchIdParamSchema), getBatch);
router.post('/batches', validate(createBatchSchema), createBatch);
router.patch('/batches/:id', validate(updateBatchSchema), updateBatch);
router.delete('/batches/:id', validate(batchIdParamSchema), deleteBatch);
router.put('/batches/:id/courses', validate(updateCoursesSchema), updateCourses);
router.post('/batches/:id/schedules', validate(createScheduleSchema), createSchedule);
router.delete('/batches/:id/schedules/:scheduleId', validate(deleteScheduleSchema), deleteSchedule);
router.post('/batches/:id/members', validate(assignMemberSchema), addBatchMember);
router.post('/batches/:id/members/bulk', validate(bulkAssignSchema), bulkAssignMembers);
router.patch('/batches/:id/members/:userId/courses', validate(updateMemberCoursesSchema), updateMemberCourses);
router.delete('/batches/:id/members/:userId', validate(removeMemberSchema), removeBatchMember);

export default router;
