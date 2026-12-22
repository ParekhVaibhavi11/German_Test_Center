-- Allow attempts for hybrid test_papers (paper_id) without requiring legacy integer test_id

ALTER TABLE attempts
  ALTER COLUMN test_id DROP NOT NULL;
