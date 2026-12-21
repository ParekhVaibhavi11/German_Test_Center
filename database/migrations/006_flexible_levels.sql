-- Allow flexible CEFR levels (A1, A2, B1, B2, C1, C2, etc.)
ALTER TABLE test_categories DROP CONSTRAINT IF EXISTS test_categories_level_check;
ALTER TABLE test_papers DROP CONSTRAINT IF EXISTS test_papers_level_check;
ALTER TABLE batches DROP CONSTRAINT IF EXISTS batches_level_check;
