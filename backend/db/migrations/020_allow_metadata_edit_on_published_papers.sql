-- Allow editing paper metadata (name, level, category_id) on published papers
-- while keeping content/scoring fields immutable.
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
      (to_jsonb(NEW) - 'status' - 'name' - 'level' - 'category_id' - 'updated_at') IS DISTINCT FROM (to_jsonb(OLD) - 'status' - 'name' - 'level' - 'category_id' - 'updated_at')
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
