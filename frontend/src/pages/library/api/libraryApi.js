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

export function unarchivePaper(paperId) {
  return mutate(`/library/${encodeURIComponent(paperId)}/unarchive`, 'POST');
}

export function deletePaper(paperId) {
  return mutate(`/library/${encodeURIComponent(paperId)}`, 'DELETE');
}

export function updatePaper(paperId, payload) {
  return mutate(`/library/${encodeURIComponent(paperId)}`, 'PATCH', payload);
}

export function updatePaperDurations(paperId, durations) {
  return mutate(`/library/${encodeURIComponent(paperId)}/durations`, 'PATCH', { durations });
}

export function updateSectionMeta(paperId, moduleName, payload) {
  return mutate(`/library/${encodeURIComponent(paperId)}/sections/${moduleName}`, 'PUT', payload);
}

export function updateQuestionCorrection(paperId, moduleName, questionId, payload) {
  return mutate(
    `/library/${encodeURIComponent(paperId)}/questions/${moduleName}/${encodeURIComponent(questionId)}`,
    'PUT',
    payload
  );
}

export function saveQuestionCorrection(paperId, moduleName, questionId, correction) {
  return mutate(
    `/library/${encodeURIComponent(paperId)}/corrections/${encodeURIComponent(moduleName)}/${encodeURIComponent(questionId)}`,
    'PUT',
    { correction }
  );
}

export function deleteQuestionCorrection(paperId, moduleName, questionId) {
  return mutate(
    `/library/${encodeURIComponent(paperId)}/corrections/${encodeURIComponent(moduleName)}/${encodeURIComponent(questionId)}`,
    'DELETE'
  );
}

export function uploadTestPackage(formData) {
  return request('/library/upload-test', {
    method: 'POST',
    body: formData,
  });
}
