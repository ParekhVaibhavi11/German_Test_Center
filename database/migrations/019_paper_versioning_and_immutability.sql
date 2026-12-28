-- Add permanent paper UID, content versioning, publication metadata, and immutability trigger on published/archived papers

ALTER TABLE test_papers
  ADD COLUMN IF NOT EXISTS paper_uid VARCHAR(120),
  ADD COLUMN IF NOT EXISTS content_version INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS source_metadata JSONB NOT NULL DEFAULT '{}'::jsonb;

UPDATE test_papers
SET paper_uid = COALESCE(paper_uid, id),
    published_at = CASE
      WHEN status = 'published' AND published_at IS NULL THEN COALESCE(updated_at, NOW())
      ELSE published_at
    END;

ALTER TABLE test_papers
  ALTER COLUMN paper_uid SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_test_papers_uid_version
  ON test_papers (paper_uid, content_version DESC);

CREATE INDEX IF NOT EXISTS idx_test_papers_replaces
  ON test_papers (replaces_test_id);

CREATE OR REPLACE FUNCTION immutable_published_paper() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.status IN ('published', 'archived') THEN
    IF TG_OP = 'DELETE' THEN
      RAISE EXCEPTION 'Published and archived papers cannot be deleted' USING ERRCODE = '23514';
    END IF;
    IF OLD.status = 'archived' AND (to_jsonb(NEW) - 'updated_at') IS DISTINCT FROM (to_jsonb(OLD) - 'updated_at') THEN
      RAISE EXCEPTION 'Archived papers are immutable' USING ERRCODE = '23514';
    END IF;
    IF OLD.status = 'published' AND (
      (to_jsonb(NEW) - 'status' - 'updated_at') IS DISTINCT FROM (to_jsonb(OLD) - 'status' - 'updated_at')
      OR NEW.status NOT IN ('published', 'archived')
    ) THEN
      RAISE EXCEPTION 'Published papers are immutable; archive and create a new draft version or use question corrections' USING ERRCODE = '23514';
    END IF;
  END IF;
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS immutable_paper ON test_papers;
CREATE TRIGGER immutable_paper
  BEFORE UPDATE OR DELETE ON test_papers
  FOR EACH ROW EXECUTE FUNCTION immutable_published_paper();
