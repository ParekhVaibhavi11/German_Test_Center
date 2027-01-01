import { API_BASE, getAuthToken, mutate, request } from '../../../shared/api/client.js';

export const fetchNotifications = () => request('/notifications', { skipCache: true, cache: 'no-store' });
export const createAnnouncement = payload => mutate('/notifications', 'POST', payload);
export const markRead = id => mutate('/notifications/' + id + '/read', 'POST');
export const markAllRead = () => mutate('/notifications/read-all', 'POST');
export const dismissAll = (scope = 'me') => mutate('/notifications/dismiss-all', 'POST', { scope });
export const confirm = id => mutate('/notifications/' + id + '/confirm', 'POST');
export const dismiss = id => mutate('/notifications/' + id + '/dismiss', 'POST');
export const dismissForStudents = id => mutate('/notifications/' + id + '/dismiss-students', 'POST');
export const remove = id => mutate('/notifications/' + id, 'DELETE');

export function subscribeNotificationStream({ onEvent }) {
  let active = true;
  let controller = null;
  let retryTimer = null;
  let retryMs = 3000;

  const connect = async () => {
    if (!active) return;
    const token = getAuthToken();
    if (!token) return;

    controller = new AbortController();
    try {
      const response = await fetch(`${API_BASE}/notifications/stream`, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'text/event-stream',
        },
        cache: 'no-store',
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        throw new Error('Stream unavailable');
      }

      retryMs = 3000;
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (active) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const chunks = buffer.split(/\r?\n\r?\n/);
        buffer = chunks.pop() || '';
        for (const chunk of chunks) {
          if (chunk.includes('event: notifications_changed')) {
            onEvent?.();
          }
        }
      }
    } catch {
      // Ignore abort / transient network errors and retry below
    }

    if (!active) return;
    const delay = retryMs;
    retryMs = Math.min(retryMs * 2, 15000);
    retryTimer = setTimeout(connect, delay);
  };

  connect();

  return () => {
    active = false;
    if (retryTimer) clearTimeout(retryTimer);
    if (controller) controller.abort();
  };
}
