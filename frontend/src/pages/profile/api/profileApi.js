import { mutate, request } from '../../../shared/api/client.js';

export const fetchProfile = (options = {}) => request('/auth/me', options);
export const updateProfile = payload => mutate('/auth/me', 'PATCH', payload);
export const changePassword = payload => mutate('/auth/change-password', 'POST', payload);
