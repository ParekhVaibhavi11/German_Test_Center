import { NotFoundError, ForbiddenError } from '../../../core/errors/AppError.js';
import * as repo from '../repositories/notifications.repository.js';
import { publishNotificationEvent } from '../services/notificationStream.js';

function normalizeTargetAudience(targetRole, targetRoles) {
  if (Array.isArray(targetRoles) && targetRoles.length > 0) {
    const unique = [...new Set(targetRoles)];
    const legacyRole =
      unique.length === 1 && (unique[0] === 'student' || unique[0] === 'teacher')
        ? unique[0]
        : 'all';
    return { targetRole: legacyRole, targetRoles: unique };
  }
  if (targetRole === 'student') {
    return { targetRole: 'student', targetRoles: ['student'] };
  }
  if (targetRole === 'teacher') {
    return { targetRole: 'teacher', targetRoles: ['teacher'] };
  }
  return { targetRole: 'all', targetRoles: ['admin', 'teacher', 'student'] };
}

function assertCanAccessNotification(actor, notification) {
  if (!notification) {
    throw new NotFoundError('Notification not found');
  }
  if (actor.role === 'admin' || notification.created_by === actor.id) return;
  if (notification.target_user_id) {
    if (notification.target_user_id !== actor.id) {
      throw new ForbiddenError('Not authorized for this notification');
    }
    return;
  }
  const roles = Array.isArray(notification.target_roles) && notification.target_roles.length > 0
    ? notification.target_roles
    : notification.target_role === 'all'
      ? ['admin', 'teacher', 'student']
      : [notification.target_role];
  if (!roles.includes(actor.role)) {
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

export async function sendNotification(
  actor,
  { title, message, targetRole, targetRoles, targetBatchIds, severity, category, requiresConfirmation, expiresAt, sessionId }
) {
  const audience = normalizeTargetAudience(targetRole, targetRoles);
  let resolvedBatchIds = null;
  if (Array.isArray(targetBatchIds) && targetBatchIds.length > 0) {
    const uniqueBatchIds = [...new Set(targetBatchIds.map(Number).filter((n) => Number.isInteger(n) && n > 0))];
    if (actor.role === 'teacher') {
      const allowed = await repo.findTeacherAssignedBatchIds(actor.id, uniqueBatchIds);
      if (allowed.length !== uniqueBatchIds.length) {
        throw new ForbiddenError('You can only target batches assigned to you');
      }
    }
    resolvedBatchIds = uniqueBatchIds.length > 0 ? uniqueBatchIds : null;
  }

  const created = await repo.createNotification({
    title,
    message,
    targetRole: audience.targetRole,
    targetRoles: audience.targetRoles,
    targetBatchIds: resolvedBatchIds,
    severity,
    category,
    requiresConfirmation,
    expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
    sessionId: sessionId || null,
    createdBy: actor.id,
  });
  publishNotificationEvent({ targetRoles: audience.targetRoles });
  if (actor?.id) {
    publishNotificationEvent({ targetUserId: actor.id });
  }
  return created;
}

export async function deleteSessionNotifications(sessionId, client) {
  if (!sessionId) return;
  await repo.deleteNotificationsBySessionId(sessionId, client);
  publishNotificationEvent();
}

export async function dismissSessionNotificationsForUser(sessionId, userId, client) {
  if (!sessionId || !userId) return;
  await repo.dismissSessionNotificationsForUser(sessionId, userId, client);
  publishNotificationEvent({ targetUserId: userId });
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
  if (actor.role === 'student') {
    throw new ForbiddenError('Students cannot dismiss or clear notifications');
  }
  const notification = await repo.findNotificationById(notificationId);
  assertCanAccessNotification(actor, notification);
  if (notification.expires_at && notification.created_by !== actor.id) {
    throw new ForbiddenError('Notifications with an expiry date cannot be cleared except by the sender');
  }
  await repo.dismissNotification(notificationId, actor.id);
  publishNotificationEvent({ targetUserId: actor.id });
}

export async function dismissAll(actor, scope = 'me') {
  if (actor.role === 'student') {
    throw new ForbiddenError('Students cannot dismiss or clear notifications');
  }
  if (scope === 'students') {
    await repo.dismissAllNotificationsForStudents();
    publishNotificationEvent({ targetRoles: ['student'] });
    return;
  }
  if (scope === 'all') {
    await repo.deleteAllNotificationsForActor(actor.id, actor.role);
    publishNotificationEvent();
    return;
  }
  await repo.dismissAllNotifications(actor.id, actor.role);
  publishNotificationEvent({ targetUserId: actor.id });
}

export async function dismissForStudents(actor, notificationId) {
  if (actor.role !== 'admin' && actor.role !== 'teacher') {
    throw new ForbiddenError('Only teachers and admins can remove notifications from students');
  }
  const notification = await repo.findNotificationById(notificationId);
  if (!notification) {
    throw new NotFoundError('Notification not found');
  }
  await repo.dismissNotificationForStudents(notificationId);
  publishNotificationEvent({ targetRoles: ['student'] });
}

export async function confirmOne(actor, notificationId) {
  const notification = await repo.findNotificationById(notificationId);
  assertCanAccessNotification(actor, notification);
  await repo.confirmNotification(notificationId, actor.id);
  publishNotificationEvent({ targetUserId: actor.id });
  publishNotificationEvent({ targetRoles: ['admin', 'teacher'] });
}

export async function removeNotification(actor, notificationId) {
  const notification = await repo.findNotificationById(notificationId);
  if (!notification) {
    throw new NotFoundError('Notification not found');
  }
  if (notification.expires_at && notification.created_by !== actor.id) {
    throw new ForbiddenError('Only the sender can delete a notification that has an expiry date');
  }
  if (actor.role !== 'admin' && notification.created_by !== actor.id) {
    throw new ForbiddenError('Not authorized to delete this announcement');
  }
  const deleted = await repo.deleteNotificationById(notificationId);
  if (!deleted) {
    throw new NotFoundError('Notification not found');
  }
  publishNotificationEvent();
}
