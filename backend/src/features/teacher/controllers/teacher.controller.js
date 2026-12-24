import { asyncHandler } from '../../../core/utils/asyncHandler.js';
import {
  findBatchesByTeacherId,
  findStudentsByTeacherId,
} from '../repositories/teacher.repository.js';

export const listTeacherBatches = asyncHandler(async (req, res) => {
  const batches = await findBatchesByTeacherId(req.user.id);
  return res.json({ batches });
});

export const listTeacherStudents = asyncHandler(async (req, res) => {
  const batchId = req.query.batchId ? Number(req.query.batchId) : null;
  const students = await findStudentsByTeacherId(req.user.id, batchId);
  return res.json({ students });
});
