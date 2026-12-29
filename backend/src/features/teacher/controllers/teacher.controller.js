import { asyncHandler } from '../../../core/utils/asyncHandler.js';
import { buildPaginatedResponse, parseListParams } from '../../../core/utils/pagination.js';
import { presence } from '../../notifications/services/presence.js';
import {
  createStudentForTeacher,
  findBatchesByTeacherId,
  findStudentsByTeacherId,
  updateStudentForTeacher,
  updateStudentStatusForTeacher,
} from '../repositories/teacher.repository.js';

export const listTeacherBatches = asyncHandler(async (req, res) => {
  const batches = await findBatchesByTeacherId(req.user.id);
  return res.json({ data: batches, batches });
});

export const listTeacherStudents = asyncHandler(async (req, res) => {
  const batchId = req.query.batchId ? Number(req.query.batchId) : null;
  const { search, page, limit, isPaged } = parseListParams(req.query);
  const result = await findStudentsByTeacherId(req.user.id, {
    batchId,
    search,
    page,
    limit,
    isPaged,
  });

  const now = Date.now();
  const students = result.rows.map((s) => ({
    ...s,
    is_online: presence.isOnline(s.id, now),
  }));
  const onlineCount = (result.matchingIds || []).filter((id) => presence.isOnline(id, now)).length;

  if (isPaged) {
    return res.json({
      ...buildPaginatedResponse('students', students, result),
      onlineCount,
    });
  }
  return res.json({ data: students, students, onlineCount });
});

export const createTeacherStudent = asyncHandler(async (req, res) => {
  try {
    const student = await createStudentForTeacher(req.user.id, req.body);
    return res.status(201).json({ student, data: student });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }
    throw err;
  }
});

export const updateTeacherStudent = asyncHandler(async (req, res) => {
  try {
    const student = await updateStudentForTeacher(req.user.id, Number(req.params.id), req.body);
    return res.json({ student, data: student });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }
    throw err;
  }
});

export const updateTeacherStudentStatus = asyncHandler(async (req, res) => {
  try {
    const student = await updateStudentStatusForTeacher(
      req.user.id,
      Number(req.params.id),
      req.body.status
    );
    return res.json({ student, data: student });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }
    throw err;
  }
});
