import { apiClient } from '../../../lib/apiClient';

export const catalogApi = {
  listLibrary: () => apiClient.get('/library'),
};
