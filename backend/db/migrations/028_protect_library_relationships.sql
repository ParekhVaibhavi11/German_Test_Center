-- Phase 3 & Phase 8: Protect test_papers relationships, published integrity, and lifecycle rules

-- 1. Prevent accidental cascade deletion of sessions or attempts when a paper is deleted
ALTER TABLE exam_sessions
  DROP CONSTRAINT IF EXISTS exam_sessions_paper_id_fkey;

ALTER TABLE exam_sessions
  ADD CONSTRAINT exam_sessions_paper_id_fkey
  FOREIGN KEY (paper_id) REFERENCES test_papers(id) ON DELETE RESTRICT;

ALTER TABLE attempts
  DROP CONSTRAINT IF EXISTS attempts_paper_id_fkey;

ALTER TABLE attempts
  ADD CONSTRAINT attempts_paper_id_fkey
  FOREIGN KEY (paper_id) REFERENCES test_papers(id) ON DELETE RESTRICT;

-- 2. Require canonical paper_id on all exam_sessions and attempts
ALTER TABLE exam_sessions
  ALTER COLUMN paper_id SET NOT NULL;

ALTER TABLE attempts
  ALTER COLUMN paper_id SET NOT NULL;

-- 3. Require valid package_hash and passed validation before a paper can be published
ALTER TABLE test_papers
  DROP CONSTRAINT IF EXISTS chk_published_paper_validated;

ALTER TABLE test_papers
  ADD CONSTRAINT chk_published_paper_validated
  CHECK (
    status <> 'published'
    OR (
      package_hash IS NOT NULL
      AND package_hash <> ''
      AND (validation->>'passed')::boolean IS TRUE
    )
  );

-- 4. Enforce lifecycle and deletion protection in immutable_published_paper()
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
      (to_jsonb(NEW) - 'status' - 'name' - 'level' - 'category_id' - 'audio_seconds' - 'updated_at')
      IS DISTINCT FROM
      (to_jsonb(OLD) - 'status' - 'name' - 'level' - 'category_id' - 'audio_seconds' - 'updated_at')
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
        (to_jsonb(NEW) - 'status' - 'published_at' - 'package_hash' - 'validation' - 'audio_seconds' - 'name' - 'level' - 'category_id' - 'updated_at')
        IS DISTINCT FROM
        (to_jsonb(OLD) - 'status' - 'published_at' - 'package_hash' - 'validation' - 'audio_seconds' - 'name' - 'level' - 'category_id' - 'updated_at')
      ) THEN
        RAISE EXCEPTION 'Archived papers can only update publication and metadata fields when publishing' USING ERRCODE = '23514';
      END IF;
    ELSIF (
      (to_jsonb(NEW) - 'status' - 'name' - 'level' - 'category_id' - 'audio_seconds' - 'updated_at')
      IS DISTINCT FROM
      (to_jsonb(OLD) - 'status' - 'name' - 'level' - 'category_id' - 'audio_seconds' - 'updated_at')
      OR NEW.status NOT IN ('archived', 'draft')
    ) THEN
      RAISE EXCEPTION 'Archived papers can only be unarchived to draft, published, or have metadata updated' USING ERRCODE = '23514';
    END IF;
  END IF;

  RETURN NEW;
END $$;
