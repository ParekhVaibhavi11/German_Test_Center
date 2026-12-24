import { apiRequest } from '../../../shared/api/api.js';

export const batchesApi = {
  getBranches: () => apiRequest('/admin/branches'),
  getCourseLevels: () => apiRequest('/admin/courses/levels'),
  listBatches: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.branchId) qs.set('branchId', String(params.branchId));
    if (params.level) qs.set('level', params.level);
    if (params.status && params.status !== 'all') qs.set('status', params.status);
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    return apiRequest(`/admin/batches?${qs.toString()}`);
  },
  getBatch: (batchId) => apiRequest(`/admin/batches/${batchId}`),
  createBatch: (payload) =>
    apiRequest('/admin/batches', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateBatch: (batchId, payload) =>
    apiRequest(`/admin/batches/${batchId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  updateCourses: (batchId, levels) =>
    apiRequest(`/admin/batches/${batchId}/courses`, {
      method: 'PUT',
      body: JSON.stringify({ levels }),
    }),
  addSchedule: (batchId, payload) =>
    apiRequest(`/admin/batches/${batchId}/schedules`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteSchedule: (batchId, scheduleId) =>
    apiRequest(`/admin/batches/${batchId}/schedules/${scheduleId}`, {
      method: 'DELETE',
    }),
  assignMember: (batchId, payload) =>
    apiRequest(`/admin/batches/${batchId}/members`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  bulkAssignMembers: (batchId, payload) =>
    apiRequest(`/admin/batches/${batchId}/members/bulk`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateMemberCourses: (batchId, userId, levels) =>
    apiRequest(`/admin/batches/${batchId}/members/${userId}/courses`, {
      method: 'PATCH',
      body: JSON.stringify({ levels }),
    }),
  removeMember: (batchId, userId, reason = '') => {
    const qs = reason ? `?reason=${encodeURIComponent(reason)}` : '';
    return apiRequest(`/admin/batches/${batchId}/members/${userId}${qs}`, {
      method: 'DELETE',
    });
  },
  listApprovedUsers: (role) => {
    const qs = new URLSearchParams({ status: 'approved' });
    if (role) qs.set('role', role);
    return apiRequest(`/admin/users?${qs.toString()}`);
  },
};
