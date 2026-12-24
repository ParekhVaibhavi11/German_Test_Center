import { pool } from '../../../core/config/db.js';

export async function listAllNotifications() {
  const { rows } = await pool.query(
    `SELECT n.id,
            n.title,
            n.message,
            n.target_role,
            n.created_at,
            u.name AS sender_name,
            COUNT(nr.user_id)::int AS read_count
     FROM notifications n
     LEFT JOIN users u ON u.id = n.created_by
     LEFT JOIN notification_reads nr ON nr.notification_id = n.id
     GROUP BY n.id, u.name
     ORDER BY n.created_at DESC
     LIMIT 50`
  );
  return rows;
}

export async function listNotificationsForUser(userId, role) {
  const { rows } = await pool.query(
    `SELECT n.id,
            n.title,
            n.message,
            n.target_role,
            n.target_user_id,
            n.created_at,
            u.name AS sender_name,
            (nr.user_id IS NOT NULL) AS is_read
     FROM notifications n
     LEFT JOIN users u ON u.id = n.created_by
     LEFT JOIN notification_reads nr
       ON nr.notification_id = n.id
      AND nr.user_id = $1
     WHERE n.target_user_id = $1
        OR (n.target_user_id IS NULL AND n.target_role IN ($2, 'all'))
     ORDER BY n.created_at DESC
     LIMIT 50`,
    [userId, role]
  );
  return rows;
}

export async function createNotification({ title, message, targetRole, createdBy }) {
  const { rows } = await pool.query(
    `INSERT INTO notifications (title, message, target_role, created_by)
     VALUES ($1, $2, $3, $4)
     RETURNING id, title, message, target_role, created_by, created_at`,
    [title, message, targetRole, createdBy]
  );
  return rows[0];
}

export async function findNotificationById(id) {
  const { rows } = await pool.query('SELECT * FROM notifications WHERE id = $1', [id]);
  return rows[0] || null;
}

export async function markNotificationRead(notificationId, userId) {
  await pool.query(
    `INSERT INTO notification_reads (notification_id, user_id)
     VALUES ($1, $2)
     ON CONFLICT (notification_id, user_id) DO NOTHING`,
    [notificationId, userId]
  );
}

export async function markAllNotificationsRead(userId, role) {
  await pool.query(
    `INSERT INTO notification_reads (notification_id, user_id)
     SELECT n.id, $1
     FROM notifications n
     WHERE n.target_user_id = $1
        OR (n.target_user_id IS NULL AND n.target_role IN ($2, 'all'))
     ON CONFLICT (notification_id, user_id) DO NOTHING`,
    [userId, role]
  );
}

export async function deleteNotificationById(id) {
  const { rowCount } = await pool.query('DELETE FROM notifications WHERE id = $1', [id]);
  return rowCount > 0;
}
