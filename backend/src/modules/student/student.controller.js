import { asyncHandler } from '../../utils/asyncHandler.js';
import { findCoursesByStudentId } from './student.repository.js';

export const listStudentCourses = asyncHandler(async (req, res) => {
  const courses = await findCoursesByStudentId(req.user.id);
  return res.json({ courses });
});
