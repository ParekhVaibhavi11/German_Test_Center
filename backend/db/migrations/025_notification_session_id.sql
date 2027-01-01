-- Link exam schedule notifications to exam_sessions so they cascade on deletion
-- and can be dismissed or replaced when a session is updated, cancelled, or completed.
ALTER TABLE notifications
  ADD COLUMN IF NOT EXISTS session_id INTEGER REFERENCES exam_sessions(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_notifications_session_id
  ON notifications (session_id)
  WHERE session_id IS NOT NULL;
