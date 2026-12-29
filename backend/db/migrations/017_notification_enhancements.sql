-- Enhance notifications with severity, optional category, confirmation flag,
-- and per-user dismiss/confirm states on notification_reads.

ALTER TABLE notifications
  ADD COLUMN IF NOT EXISTS severity VARCHAR(16) NOT NULL DEFAULT 'info'
    CHECK (severity IN ('info', 'warning', 'critical', 'success')),
  ADD COLUMN IF NOT EXISTS category VARCHAR(40),
  ADD COLUMN IF NOT EXISTS requires_confirmation BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE notification_reads
  ALTER COLUMN read_at DROP NOT NULL,
  ALTER COLUMN read_at DROP DEFAULT,
  ADD COLUMN IF NOT EXISTS dismissed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_notification_reads_user_dismissed
  ON notification_reads (user_id, dismissed_at)
  WHERE dismissed_at IS NOT NULL;
