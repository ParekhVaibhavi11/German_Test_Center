-- Allow full test paper lifecycle transitions in immutable_published_paper():
-- 1. Published papers can transition to 'draft' (unpublish) or 'archived', and cannot be deleted directly.
-- 2. Archived papers can transition to 'draft' (unarchive/unpublish) or 'published' (re-publish), and can be deleted if unused.
CREATE OR REPLACE FUNCTION immutable_published_paper() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.status = 'published' THEN
      RAISE EXCEPTION 'Published papers cannot be deleted directly' USING ERRCODE = '23514';
    END IF;
    RETURN OLD;
  END IF;

  IF OLD.status = 'published' THEN
    IF (
      (to_jsonb(NEW) - 'status' - 'name' - 'level' - 'category_id' - 'updated_at')
      IS DISTINCT FROM
      (to_jsonb(OLD) - 'status' - 'name' - 'level' - 'category_id' - 'updated_at')
      OR NEW.status NOT IN ('published', 'archived', 'draft')
    ) THEN
      RAISE EXCEPTION 'Published papers are immutable; unpublish to draft or use question corrections' USING ERRCODE = '23514';
    END IF;
  ELSIF OLD.status = 'archived' THEN
    IF NEW.status = 'published' THEN
      IF (
        (to_jsonb(NEW) - 'status' - 'published_at' - 'package_hash' - 'validation' - 'name' - 'level' - 'category_id' - 'updated_at')
        IS DISTINCT FROM
        (to_jsonb(OLD) - 'status' - 'published_at' - 'package_hash' - 'validation' - 'name' - 'level' - 'category_id' - 'updated_at')
      ) THEN
        RAISE EXCEPTION 'Archived papers can only update publication and metadata fields when publishing' USING ERRCODE = '23514';
      END IF;
    ELSIF (
      (to_jsonb(NEW) - 'status' - 'name' - 'level' - 'category_id' - 'updated_at')
      IS DISTINCT FROM
      (to_jsonb(OLD) - 'status' - 'name' - 'level' - 'category_id' - 'updated_at')
      OR NEW.status NOT IN ('archived', 'draft')
    ) THEN
      RAISE EXCEPTION 'Archived papers can only be unarchived to draft, published, or have metadata updated' USING ERRCODE = '23514';
    END IF;
  END IF;

  RETURN NEW;
END $$;
