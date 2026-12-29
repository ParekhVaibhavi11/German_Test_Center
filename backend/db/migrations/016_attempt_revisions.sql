-- 016_attempt_revisions.sql
-- Non-destructive student revision copy for completed/graded attempts

CREATE TABLE IF NOT EXISTS attempt_revisions (
  id SERIAL PRIMARY KEY,
  attempt_id INTEGER UNIQUE NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  revised_responses_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  revealed_questions_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  revised_score NUMERIC(6,2) NOT NULL DEFAULT 0,
  revised_max NUMERIC(6,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_attempt_revisions_attempt_user
  ON attempt_revisions (attempt_id, user_id);
