import { pool } from '../../../core/config/db.js';

export async function listSentNotifications(userId, role) {
  const isAdmin = role === 'admin';
  const whereClause = isAdmin ? 'n.target_user_id IS NULL' : 'n.created_by = $1';
  const params = isAdmin ? [] : [userId];

  const { rows } = await pool.query(
    `SELECT n.id,
            n.title,
            n.message,
            n.target_role,
            n.target_roles,
            n.severity,
            n.category,
            n.requires_confirmation,
            n.expires_at,
            n.created_by,
            n.created_at,
            u.name AS sender_name,
            COUNT(nr.user_id) FILTER (WHERE nr.read_at IS NOT NULL)::int AS read_count
     FROM notifications n
     LEFT JOIN users u ON u.id = n.created_by
     LEFT JOIN notification_reads nr ON nr.notification_id = n.id
     WHERE ${whereClause}
     GROUP BY n.id, u.name
     ORDER BY n.created_at DESC
     LIMIT 50`,
    params
  );
  return rows;
}

export async function listNotificationsForUser(userId, role) {
  const { rows } = await pool.query(
    `SELECT n.id,
            n.title,
            n.message,
            n.target_role,
            n.target_roles,
            n.target_user_id,
            n.severity,
            n.category,
            n.requires_confirmation,
            n.expires_at,
            n.created_by,
            n.created_at,
            u.name AS sender_name,
            (nr.read_at IS NOT NULL) AS is_read,
            (nr.confirmed_at IS NOT NULL) AS is_confirmed,
            nr.confirmed_at
     FROM notifications n
     LEFT JOIN users u ON u.id = n.created_by
     LEFT JOIN notification_reads nr
       ON nr.notification_id = n.id
      AND nr.user_id = $1
     WHERE (
         n.target_user_id = $1
         OR (n.target_user_id IS NULL AND $2 = ANY(n.target_roles))
       )
       AND (n.expires_at IS NULL OR n.expires_at > NOW())
       AND nr.dismissed_at IS NULL
     ORDER BY n.created_at DESC
     LIMIT 50`,
    [userId, role]
  );
  return rows;
}

export async function createNotification({
  title,
  message,
  targetRole,
  targetRoles,
  severity = 'info',
  category = null,
  requiresConfirmation = false,
  expiresAt = null,
  sessionId = null,
  createdBy,
}) {
  const { rows } = await pool.query(
    `INSERT INTO notifications (title, message, target_role, target_roles, severity, category, requires_confirmation, expires_at, session_id, created_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING id, title, message, target_role, target_roles, severity, category, requires_confirmation, expires_at, session_id, created_by, created_at`,
    [
      title,
      message,
      targetRole,
      targetRoles,
      severity,
      category || null,
      Boolean(requiresConfirmation),
      expiresAt || null,
      sessionId || null,
      createdBy,
    ]
  );
  return rows[0];
}

export async function deleteNotificationsBySessionId(sessionId, client) {
  const db = client || pool;
  await db.query('DELETE FROM notifications WHERE session_id = $1', [sessionId]);
}

export async function dismissSessionNotificationsForUser(sessionId, userId, client) {
  const db = client || pool;
  await db.query(
    `INSERT INTO notification_reads (notification_id, user_id, dismissed_at)
     SELECT n.id, $2, NOW()
     FROM notifications n
     WHERE n.session_id = $1
     ON CONFLICT (notification_id, user_id)
     DO UPDATE SET dismissed_at = COALESCE(notification_reads.dismissed_at, NOW())`,
    [sessionId, userId]
  );
}

export async function findNotificationById(id) {
  const { rows } = await pool.query('SELECT * FROM notifications WHERE id = $1', [id]);
  return rows[0] || null;
}

export async function markNotificationRead(notificationId, userId) {
  await pool.query(
    `INSERT INTO notification_reads (notification_id, user_id, read_at)
     VALUES ($1, $2, NOW())
     ON CONFLICT (notification_id, user_id)
     DO UPDATE SET read_at = COALESCE(notification_reads.read_at, NOW())`,
    [notificationId, userId]
  );
}

export async function markAllNotificationsRead(userId, role) {
  await pool.query(
    `INSERT INTO notification_reads (notification_id, user_id, read_at)
     SELECT n.id, $1, NOW()
     FROM notifications n
     WHERE (
         n.target_user_id = $1
         OR (n.target_user_id IS NULL AND $2 = ANY(n.target_roles))
       )
       AND (n.expires_at IS NULL OR n.expires_at > NOW())
     ON CONFLICT (notification_id, user_id)
     DO UPDATE SET read_at = COALESCE(notification_reads.read_at, NOW())`,
    [userId, role]
  );
}

export async function dismissNotification(notificationId, userId) {
  await pool.query(
    `INSERT INTO notification_reads (notification_id, user_id, dismissed_at)
     VALUES ($1, $2, NOW())
     ON CONFLICT (notification_id, user_id)
     DO UPDATE SET dismissed_at = COALESCE(notification_reads.dismissed_at, NOW())`,
    [notificationId, userId]
  );
}

export async function dismissAllNotifications(userId, role) {
  await pool.query(
    `INSERT INTO notification_reads (notification_id, user_id, dismissed_at)
     SELECT n.id, $1, NOW()
     FROM notifications n
     WHERE (
         n.target_user_id = $1
         OR (n.target_user_id IS NULL AND $2 = ANY(n.target_roles))
       )
       AND (n.expires_at IS NULL OR n.created_by = $1)
     ON CONFLICT (notification_id, user_id)
     DO UPDATE SET dismissed_at = COALESCE(notification_reads.dismissed_at, NOW())`,
    [userId, role]
  );
}

export async function confirmNotification(notificationId, userId) {
  await pool.query(
    `INSERT INTO notification_reads (notification_id, user_id, read_at, confirmed_at)
     VALUES ($1, $2, NOW(), NOW())
     ON CONFLICT (notification_id, user_id)
     DO UPDATE SET
       read_at = COALESCE(notification_reads.read_at, NOW()),
       confirmed_at = COALESCE(notification_reads.confirmed_at, NOW())`,
    [notificationId, userId]
  );
}

export async function deleteNotificationById(id) {
  const { rowCount } = await pool.query('DELETE FROM notifications WHERE id = $1', [id]);
  return rowCount > 0;
}
