import { NotFoundError, ForbiddenError } from '../../../core/errors/AppError.js';
import * as repo from '../repositories/notifications.repository.js';

export async function getNotificationsForActor(user) {
  if (user.role === 'admin') {
    const notifications = await repo.listAllNotifications();
    return { notifications, unreadCount: 0 };
  }
  const notifications = await repo.listNotificationsForUser(user.id, user.role);
  const unreadCount = notifications.filter((n) => !n.is_read).length;
  return { notifications, unreadCount };
}

export async function sendNotification(actor, { title, message, targetRole }) {
  return repo.createNotification({
    title,
    message,
    targetRole,
    createdBy: actor.id,
  });
}

export async function markRead(actor, notificationId) {
  const notification = await repo.findNotificationById(notificationId);
  if (!notification) {
    throw new NotFoundError('Notification not found');
  }
  if (actor.role !== 'admin' && notification.target_role !== 'all' && notification.target_role !== actor.role) {
    throw new ForbiddenError('Not authorized for this notification');
  }
  await repo.markNotificationRead(notificationId, actor.id);
}

export async function markAllRead(actor) {
  if (actor.role === 'admin') return;
  await repo.markAllNotificationsRead(actor.id, actor.role);
}

export async function removeNotification(notificationId) {
  const deleted = await repo.deleteNotificationById(notificationId);
  if (!deleted) {
    throw new NotFoundError('Notification not found');
  }
}
