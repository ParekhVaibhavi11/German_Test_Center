import { NotFoundError, ForbiddenError } from '../../../core/errors/AppError.js';
import * as repo from '../repositories/notifications.repository.js';

function assertCanAccessNotification(actor, notification) {
  if (!notification) {
    throw new NotFoundError('Notification not found');
  }
  if (actor.role === 'admin') return;
  if (notification.target_user_id) {
    if (notification.target_user_id !== actor.id) {
      throw new ForbiddenError('Not authorized for this notification');
    }
    return;
  }
  if (notification.target_role !== 'all' && notification.target_role !== actor.role) {
    throw new ForbiddenError('Not authorized for this notification');
  }
}

export async function getNotificationsForActor(user) {
  const notifications = await repo.listNotificationsForUser(user.id, user.role);
  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const sent =
    user.role === 'admin' || user.role === 'teacher'
      ? await repo.listSentNotifications(user.id, user.role)
      : [];
  return { notifications, unreadCount, sent };
}

export async function sendNotification(actor, { title, message, targetRole, severity, category, requiresConfirmation }) {
  return repo.createNotification({
    title,
    message,
    targetRole,
    severity,
    category,
    requiresConfirmation,
    createdBy: actor.id,
  });
}

export async function markRead(actor, notificationId) {
  const notification = await repo.findNotificationById(notificationId);
  assertCanAccessNotification(actor, notification);
  await repo.markNotificationRead(notificationId, actor.id);
}

export async function markAllRead(actor) {
  await repo.markAllNotificationsRead(actor.id, actor.role);
}

export async function dismissOne(actor, notificationId) {
  const notification = await repo.findNotificationById(notificationId);
  assertCanAccessNotification(actor, notification);
  await repo.dismissNotification(notificationId, actor.id);
}

export async function dismissAll(actor) {
  await repo.dismissAllNotifications(actor.id, actor.role);
}

export async function confirmOne(actor, notificationId) {
  const notification = await repo.findNotificationById(notificationId);
  assertCanAccessNotification(actor, notification);
  await repo.confirmNotification(notificationId, actor.id);
}

export async function removeNotification(actor, notificationId) {
  const notification = await repo.findNotificationById(notificationId);
  if (!notification) {
    throw new NotFoundError('Notification not found');
  }
  if (actor.role !== 'admin' && notification.created_by !== actor.id) {
    throw new ForbiddenError('Not authorized to delete this announcement');
  }
  const deleted = await repo.deleteNotificationById(notificationId);
  if (!deleted) {
    throw new NotFoundError('Notification not found');
  }
}
