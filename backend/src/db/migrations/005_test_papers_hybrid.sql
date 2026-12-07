-- Hybrid storage schema for German CBT test papers & post-publish corrections

CREATE TABLE IF NOT EXISTS test_papers (
  id VARCHAR(120) PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  level VARCHAR(10) NOT NULL DEFAULT 'A1' CHECK (level IN ('A1', 'A2')),
  category_id INTEGER REFERENCES test_categories(id) ON DELETE SET NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  package_hash TEXT,
  audio_seconds INTEGER NOT NULL DEFAULT 0,
  validation JSONB NOT NULL DEFAULT '{}'::jsonb,
  replaces_test_id VARCHAR(120) REFERENCES test_papers(id) ON DELETE SET NULL,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS question_corrections (
  id SERIAL PRIMARY KEY,
  test_id VARCHAR(120) NOT NULL REFERENCES test_papers(id) ON DELETE CASCADE,
  module VARCHAR(30) NOT NULL,
  question_id VARCHAR(80) NOT NULL,
  correction_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (test_id, module, question_id)
);

ALTER TABLE exam_sessions
  ADD COLUMN IF NOT EXISTS paper_id VARCHAR(120) REFERENCES test_papers(id) ON DELETE CASCADE;

ALTER TABLE attempts
  ADD COLUMN IF NOT EXISTS paper_id VARCHAR(120) REFERENCES test_papers(id) ON DELETE CASCADE;
