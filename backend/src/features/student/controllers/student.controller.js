import { asyncHandler } from '../../../core/utils/asyncHandler.js';
import { findCoursesByStudentId } from '../repositories/student.repository.js';

export const listStudentCourses = asyncHandler(async (req, res) => {
  const courses = await findCoursesByStudentId(req.user.id);
  return res.json({ courses });
});
