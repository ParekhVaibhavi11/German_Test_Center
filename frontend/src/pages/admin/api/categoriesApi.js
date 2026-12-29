import { mutate, request } from '../../../shared/api/client.js';

export function fetchAdminCategories(options = {}) {
  return request('/admin/categories', options);
}

export function createCategory(payload) {
  return mutate('/admin/categories', 'POST', payload);
}

export function renameCategory(categoryId, payload) {
  return mutate(`/admin/categories/${categoryId}`, 'PATCH', payload);
}

export function deleteCategory(categoryId) {
  return mutate(`/admin/categories/${categoryId}`, 'DELETE');
}

export function assignCategoryTests(categoryId, testIds) {
  return mutate(`/admin/categories/${categoryId}/tests`, 'PUT', { testIds });
}

export const fetchCourseLevels = () => request('/admin/courses/levels');
