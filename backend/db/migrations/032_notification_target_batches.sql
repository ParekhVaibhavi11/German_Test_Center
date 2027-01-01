-- 032_notification_target_batches.sql
-- Optional batch-level targeting for student notifications (e.g. teacher's batch students vs all students)

ALTER TABLE notifications
  ADD COLUMN IF NOT EXISTS target_batch_ids INTEGER[] DEFAULT NULL;

CREATE INDEX IF NOT EXISTS idx_notifications_target_batch_ids
  ON notifications USING GIN (target_batch_ids)
  WHERE target_batch_ids IS NOT NULL;
