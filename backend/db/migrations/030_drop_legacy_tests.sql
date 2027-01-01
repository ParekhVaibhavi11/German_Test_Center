-- Phase 10: Remove legacy tests table and unused integer test_id columns

ALTER TABLE exam_sessions DROP COLUMN IF EXISTS test_id;
ALTER TABLE attempts DROP COLUMN IF EXISTS test_id;
DROP TABLE IF EXISTS tests;
