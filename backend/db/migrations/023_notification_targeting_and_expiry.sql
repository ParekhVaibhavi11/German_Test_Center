-- Add multi-role targeting (target_roles) and optional expiry (expires_at) to notifications.
ALTER TABLE notifications
  ADD COLUMN IF NOT EXISTS target_roles TEXT[] NOT NULL DEFAULT ARRAY['admin', 'teacher', 'student'],
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;

UPDATE notifications
SET target_roles = CASE
  WHEN target_role = 'student' THEN ARRAY['student']
  WHEN target_role = 'teacher' THEN ARRAY['teacher']
  ELSE ARRAY['admin', 'teacher', 'student']
END
WHERE target_roles = ARRAY['admin', 'teacher', 'student']
  AND target_role IN ('student', 'teacher');

CREATE INDEX IF NOT EXISTS idx_notifications_target_roles
  ON notifications USING GIN (target_roles);

CREATE INDEX IF NOT EXISTS idx_notifications_expires_at
  ON notifications (expires_at)
  WHERE expires_at IS NOT NULL;
