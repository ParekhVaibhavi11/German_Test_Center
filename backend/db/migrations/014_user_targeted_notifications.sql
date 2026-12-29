-- Allow targeted notifications to specific users (e.g., batch assignment updates)
ALTER TABLE notifications
  ADD COLUMN IF NOT EXISTS target_user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_notifications_target_user_created
  ON notifications (target_user_id, created_at DESC)
  WHERE target_user_id IS NOT NULL;
