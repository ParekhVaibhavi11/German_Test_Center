-- Phase 4: Separate paper presentation type (test_categories) from operational usage (practice vs exam)

ALTER TABLE test_papers
  ADD COLUMN IF NOT EXISTS usage_mode VARCHAR(20) NOT NULL DEFAULT 'exam'
  CHECK (usage_mode IN ('practice', 'exam'));

CREATE OR REPLACE FUNCTION immutable_published_paper() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  has_usage BOOLEAN;
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.status = 'published' THEN
      RAISE EXCEPTION 'Published papers cannot be deleted directly' USING ERRCODE = '23514';
    END IF;
    SELECT (
      EXISTS (SELECT 1 FROM exam_sessions WHERE paper_id = OLD.id)
      OR EXISTS (SELECT 1 FROM attempts WHERE paper_id = OLD.id)
    ) INTO has_usage;
    IF has_usage THEN
      RAISE EXCEPTION 'Papers referenced by exam sessions or student attempts cannot be deleted' USING ERRCODE = '23514';
    END IF;
    RETURN OLD;
  END IF;

  IF OLD.status = 'published' THEN
    IF (
      (to_jsonb(NEW) - 'status' - 'name' - 'level' - 'category_id' - 'usage_mode' - 'audio_seconds' - 'updated_at')
      IS DISTINCT FROM
      (to_jsonb(OLD) - 'status' - 'name' - 'level' - 'category_id' - 'usage_mode' - 'audio_seconds' - 'updated_at')
      OR NEW.status NOT IN ('published', 'archived', 'draft')
    ) THEN
      RAISE EXCEPTION 'Published papers are immutable; unpublish to draft or use question corrections' USING ERRCODE = '23514';
    END IF;

    IF NEW.status = 'draft' THEN
      SELECT (
        EXISTS (SELECT 1 FROM exam_sessions WHERE paper_id = OLD.id)
        OR EXISTS (SELECT 1 FROM attempts WHERE paper_id = OLD.id)
      ) INTO has_usage;
      IF has_usage THEN
        RAISE EXCEPTION 'Published papers with exam sessions or student attempts cannot be unpublished to draft; archive instead' USING ERRCODE = '23514';
      END IF;
    END IF;
  ELSIF OLD.status = 'archived' THEN
    IF NEW.status = 'published' THEN
      IF (
        (to_jsonb(NEW) - 'status' - 'published_at' - 'package_hash' - 'validation' - 'audio_seconds' - 'name' - 'level' - 'category_id' - 'usage_mode' - 'updated_at')
        IS DISTINCT FROM
        (to_jsonb(OLD) - 'status' - 'published_at' - 'package_hash' - 'validation' - 'audio_seconds' - 'name' - 'level' - 'category_id' - 'usage_mode' - 'updated_at')
      ) THEN
        RAISE EXCEPTION 'Archived papers can only update publication and metadata fields when publishing' USING ERRCODE = '23514';
      END IF;
    ELSIF (
      (to_jsonb(NEW) - 'status' - 'name' - 'level' - 'category_id' - 'usage_mode' - 'audio_seconds' - 'updated_at')
      IS DISTINCT FROM
      (to_jsonb(OLD) - 'status' - 'name' - 'level' - 'category_id' - 'usage_mode' - 'audio_seconds' - 'updated_at')
      OR NEW.status NOT IN ('archived', 'draft')
    ) THEN
      RAISE EXCEPTION 'Archived papers can only be unarchived to draft, published, or have metadata updated' USING ERRCODE = '23514';
    END IF;
  END IF;

  RETURN NEW;
END $$;

UPDATE test_papers tp
SET usage_mode = 'practice'
FROM test_categories tc
WHERE tp.category_id = tc.id
  AND tc.slug IN ('worksheet', 'b1-worksheet', 'practice-test')
  AND tp.usage_mode <> 'practice';

CREATE INDEX IF NOT EXISTS idx_test_papers_usage_level_status
  ON test_papers (usage_mode, level, status);
