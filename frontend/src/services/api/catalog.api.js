import { apiClient } from '../apiClient';

export const catalogApi = {
  listLibrary: () => apiClient.get('/library'),
};
