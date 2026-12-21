-- Enhance exam_sessions for hybrid test_papers scheduling (Admin & Teacher)

ALTER TABLE exam_sessions
  ALTER COLUMN test_id DROP NOT NULL;

ALTER TABLE exam_sessions
  ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'scheduled'
    CHECK (status IN ('scheduled', 'cancelled'));

ALTER TABLE exam_sessions
  ADD COLUMN IF NOT EXISTS created_by INTEGER REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE exam_sessions
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_exam_sessions_batch_start
  ON exam_sessions (batch_id, start_time DESC);

CREATE INDEX IF NOT EXISTS idx_exam_sessions_paper
  ON exam_sessions (paper_id);
