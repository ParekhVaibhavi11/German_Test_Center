-- 031_user_course_levels.sql
-- Support multiple individual course levels per student (e.g. A1 + A2)
-- while keeping legacy users.course_level synced to course_levels[1] (or NULL).

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS course_levels TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_users_course_levels_valid'
  ) THEN
    ALTER TABLE users
      ADD CONSTRAINT chk_users_course_levels_valid
      CHECK (course_levels <@ ARRAY['A1', 'A2', 'B1']::TEXT[]);
  END IF;
END $$;

UPDATE users
SET course_levels = ARRAY[UPPER(TRIM(course_level))]::TEXT[]
WHERE course_level IS NOT NULL
  AND UPPER(TRIM(course_level)) IN ('A1', 'A2', 'B1')
  AND cardinality(course_levels) = 0;
