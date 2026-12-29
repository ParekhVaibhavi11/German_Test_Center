ALTER TABLE users DROP CONSTRAINT IF EXISTS users_course_level_check;
ALTER TABLE users
  ADD CONSTRAINT users_course_level_check
  CHECK (course_level IN ('A1', 'A2', 'B1'));

INSERT INTO test_categories (level, name, slug)
VALUES
  ('B1', 'Unit Test', 'b1-unit-test'),
  ('B1', 'Full Test', 'b1-full-test'),
  ('B1', 'Worksheet', 'b1-worksheet')
ON CONFLICT (level, slug) DO NOTHING;
