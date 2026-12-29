import { mutate, request } from '../../../shared/api/client.js';

export function fetchUsers(options = {}) {
  return request('/admin/users', options);
}

export function fetchAdminBatches(options = {}) {
  return request('/admin/batches', options);
}

export function fetchAdminBranches(options = {}) {
  return request('/admin/branches', options);
}

export function createUser(payload) {
  return mutate('/admin/users', 'POST', payload);
}

export function updateUser(userId, payload) {
  return mutate(`/admin/users/${userId}`, 'PATCH', payload);
}

export function updateUserStatus(userId, payload) {
  return mutate(`/admin/users/${userId}/status`, 'PATCH', payload);
}

export function updateUserRole(userId, payload) {
  return mutate(`/admin/users/${userId}/role`, 'PATCH', payload);
}

export function bulkUserAction(payload) {
  return mutate('/admin/users/bulk-action', 'POST', payload);
}

export function parseUsersUploadFile(formData) {
  return request('/admin/users/parse-file', {
    method: 'POST',
    body: formData,
  });
}

export function bulkCreateUsers(payload) {
  return mutate('/admin/users/bulk', 'POST', payload);
}

export function fetchTeacherBatches(options = {}) {
  return request('/teacher/batches', options);
}

export const fetchTeacherStudents = (options = {}) => request('/teacher/students', options);
export const createStudent = payload => mutate('/teacher/students', 'POST', payload);
