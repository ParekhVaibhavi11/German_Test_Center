import { asyncHandler } from '../../../core/utils/asyncHandler.js';
import {
  addBatchSchedule,
  assignBatchMember,
  bulkAssignBatchMembers,
  createNewBatch,
  deleteExistingBatch,
  getAllBatches,
  getBatchDetails,
  getBranchesCatalog,
  getCourseLevelsCatalog,
  removeBatchMemberById,
  removeBatchSchedule,
  updateBatchCourses,
  updateExistingBatch,
  updateMemberCourses as updateBatchMemberCourses,
} from '../services/batches.service.js';

export const listBranches = asyncHandler(async (_req, res) => {
  const branches = await getBranchesCatalog();
  return res.json({ branches });
});

export const listCourseLevels = asyncHandler(async (_req, res) => {
  const levels = await getCourseLevelsCatalog();
  return res.json({ levels });
});

export const listBatches = asyncHandler(async (req, res) => {
  const data = await getAllBatches(req.query);
  return res.json(data);
});

export const getBatch = asyncHandler(async (req, res) => {
  const batch = await getBatchDetails(Number(req.params.id));
  return res.json({ batch });
});

export const createBatch = asyncHandler(async (req, res) => {
  const batch = await createNewBatch(req.body, req.user?.id);
  return res.status(201).json({ batch });
});

export const updateBatch = asyncHandler(async (req, res) => {
  const batch = await updateExistingBatch(Number(req.params.id), req.body, req.user?.id);
  return res.json({ batch });
});

export const deleteBatch = asyncHandler(async (req, res) => {
  const result = await deleteExistingBatch(Number(req.params.id));
  return res.json(result);
});

export const updateCourses = asyncHandler(async (req, res) => {
  const batch = await updateBatchCourses(Number(req.params.id), req.body.levels, req.user?.id);
  return res.json({ batch });
});

export const createSchedule = asyncHandler(async (req, res) => {
  const batch = await addBatchSchedule(Number(req.params.id), req.body, req.user?.id);
  return res.status(201).json({ batch });
});

export const deleteSchedule = asyncHandler(async (req, res) => {
  const batch = await removeBatchSchedule(Number(req.params.id), Number(req.params.scheduleId), req.user?.id);
  return res.json({ batch });
});

export const addBatchMember = asyncHandler(async (req, res) => {
  const batch = await assignBatchMember(Number(req.params.id), req.body, req.user?.id);
  return res.json({ batch, message: 'Member assigned to batch' });
});

export const bulkAssignMembers = asyncHandler(async (req, res) => {
  const result = await bulkAssignBatchMembers(Number(req.params.id), req.body, req.user?.id);
  return res.json(result);
});

export const updateMemberCourses = asyncHandler(async (req, res) => {
  const batch = await updateBatchMemberCourses(
    Number(req.params.id),
    Number(req.params.userId),
    req.body.levels,
    req.user?.id
  );
  return res.json({ batch });
});

export const removeBatchMember = asyncHandler(async (req, res) => {
  const batch = await removeBatchMemberById(
    Number(req.params.id),
    Number(req.params.userId),
    req.query?.reason,
    req.user?.id
  );
  return res.json({ batch, message: 'Member removed from batch' });
});
