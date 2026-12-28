import { mutate, request } from '../../../shared/api/client.js';

export function fetchLibrary(options = {}) {
  return request('/library', options);
}

export function fetchLibraryCategories(options = {}) {
  return request('/library/categories', options);
}

export function fetchPaperDetails(paperId, options = {}) {
  return request(`/library/${encodeURIComponent(paperId)}/details`, options);
}

export function fetchPaperModuleBundle(paperId, moduleName, options = {}) {
  return request(`/library/${encodeURIComponent(paperId)}/bundle/${moduleName}`, options);
}

export function bulkLibraryAction(payload) {
  return mutate('/library/bulk-action', 'POST', payload);
}

export function publishPaper(paperId) {
  return mutate(`/library/${encodeURIComponent(paperId)}/publish`, 'POST');
}

export function unpublishPaper(paperId) {
  return mutate(`/library/${encodeURIComponent(paperId)}/unpublish`, 'POST');
}

export function archivePaper(paperId) {
  return mutate(`/library/${encodeURIComponent(paperId)}/archive`, 'POST');
}

export function updatePaperDurations(paperId, durations) {
  return mutate(`/library/${encodeURIComponent(paperId)}/durations`, 'PATCH', durations);
}

export function updateSectionMeta(paperId, moduleName, payload) {
  return mutate(`/library/${encodeURIComponent(paperId)}/sections/${moduleName}`, 'PATCH', payload);
}

export function updateQuestionCorrection(paperId, moduleName, questionId, payload) {
  return mutate(
    `/library/${encodeURIComponent(paperId)}/questions/${moduleName}/${encodeURIComponent(questionId)}`,
    'PATCH',
    payload
  );
}

export function uploadTestPackage(formData) {
  return request('/admin/upload-test', {
    method: 'POST',
    body: formData,
    timeoutMs: 120000,
  });
}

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
