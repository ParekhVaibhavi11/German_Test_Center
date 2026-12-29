import { mutate, request } from '../../../shared/api/client.js';

export const fetchNotifications = () => request('/notifications');
export const createAnnouncement = payload => mutate('/notifications', 'POST', payload);
export const markRead = id => mutate('/notifications/' + id + '/read', 'POST');
export const markAllRead = () => mutate('/notifications/read-all', 'POST');
export const dismissAll = () => mutate('/notifications/dismiss-all', 'POST');
export const confirm = id => mutate('/notifications/' + id + '/confirm', 'POST');
export const dismiss = id => mutate('/notifications/' + id + '/dismiss', 'POST');
export const remove = id => mutate('/notifications/' + id, 'DELETE');
