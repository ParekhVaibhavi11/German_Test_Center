import { mutate, request } from '../../../shared/api/client.js';

export const batchesApi = {
  fetchTeacherBatches: () => request('/teacher/batches'),
  getBranches: (options = {}) => request('/admin/branches', options),
  getCourseLevels: (options = {}) => request('/admin/courses/levels', options),
  listBatches: (params = {}, options = {}) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.branchId) qs.set('branchId', String(params.branchId));
    if (params.level) qs.set('level', params.level);
    if (params.status && params.status !== 'all') qs.set('status', params.status);
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    return request(`/admin/batches?${qs.toString()}`, options);
  },
  getBatch: (batchId, options = {}) => request(`/admin/batches/${batchId}`, options),
  createBatch: (payload) => mutate('/admin/batches', 'POST', payload),
  updateBatch: (batchId, payload) => mutate(`/admin/batches/${batchId}`, 'PATCH', payload),
  deleteBatch: (batchId) => mutate(`/admin/batches/${batchId}`, 'DELETE'),
  updateCourses: (batchId, levels) => mutate(`/admin/batches/${batchId}/courses`, 'PUT', { levels }),
  addSchedule: (batchId, payload) => mutate(`/admin/batches/${batchId}/schedules`, 'POST', payload),
  deleteSchedule: (batchId, scheduleId) =>
    mutate(`/admin/batches/${batchId}/schedules/${scheduleId}`, 'DELETE'),
  assignMember: (batchId, payload) => mutate(`/admin/batches/${batchId}/members`, 'POST', payload),
  bulkAssignMembers: (batchId, payload) =>
    mutate(`/admin/batches/${batchId}/members/bulk`, 'POST', payload),
  updateMemberCourses: (batchId, userId, levels) =>
    mutate(`/admin/batches/${batchId}/members/${userId}/courses`, 'PATCH', { levels }),
  removeMember: (batchId, userId, reason = '') => {
    const qs = reason ? `?reason=${encodeURIComponent(reason)}` : '';
    return mutate(`/admin/batches/${batchId}/members/${userId}${qs}`, 'DELETE');
  },
  listApprovedUsers: (role, options = {}) => {
    const qs = new URLSearchParams({ status: 'approved' });
    if (role) qs.set('role', role);
    return request(`/admin/users?${qs.toString()}`, options);
  },
  listTeacherBatches: (options = {}) => request('/teacher/batches', options),
};
