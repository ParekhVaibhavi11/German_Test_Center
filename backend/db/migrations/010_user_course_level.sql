ALTER TABLE users
  ADD COLUMN IF NOT EXISTS course_level VARCHAR(16) NULL
    CHECK (course_level IN ('A1', 'A2'));
