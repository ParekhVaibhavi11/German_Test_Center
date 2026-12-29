-- Track exam proctoring warnings (fullscreen exit, tab switch, leave attempt) on attempts

ALTER TABLE attempts
  ADD COLUMN IF NOT EXISTS warning_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS warning_events JSONB NOT NULL DEFAULT '[]'::jsonb;
