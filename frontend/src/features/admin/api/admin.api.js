import { apiClient } from '../../../lib/apiClient';

export const adminApi = {
  listUsers: () => apiClient.get('/admin/users'),
  createUser: (payload) => apiClient.post('/admin/users', payload),
  updateUser: (id, payload) => apiClient.patch(`/admin/users/${id}`, payload),
  updateUserStatus: (id, status) => apiClient.patch(`/admin/users/${id}/status`, { status }),
  updateUserRole: (id, role) => apiClient.patch(`/admin/users/${id}/role`, { role }),

  listBatches: () => apiClient.get('/admin/batches'),
  createBatch: (payload) => apiClient.post('/admin/batches', payload),
  updateBatch: (id, payload) => apiClient.patch(`/admin/batches/${id}`, payload),
  addBatchMember: (id, userId) => apiClient.post(`/admin/batches/${id}/members`, { userId }),
  removeBatchMember: (id, userId) => apiClient.delete(`/admin/batches/${id}/members/${userId}`),

  listCategories: () => apiClient.get('/admin/categories'),
  createCategory: (payload) => apiClient.post('/admin/categories', payload),
  updateCategory: (id, payload) => apiClient.patch(`/admin/categories/${id}`, payload),
  deleteCategory: (id) => apiClient.delete(`/admin/categories/${id}`),
  assignCategoryTests: (id, testIds) => apiClient.put(`/admin/categories/${id}/tests`, { testIds }),

  uploadTest: (formData) => apiClient.post('/admin/upload-test', formData),
};
