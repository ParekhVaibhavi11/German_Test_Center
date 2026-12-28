-- German-language search normalization function (separate from exam grading)
CREATE OR REPLACE FUNCTION normalize_german_search(input TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
STRICT
AS $$
  SELECT TRIM(
    REGEXP_REPLACE(
      REPLACE(
        REPLACE(
          REPLACE(
            REPLACE(
              LOWER(NORMALIZE(COALESCE(input, ''), NFC)),
              'ß', 'ss'
            ),
            'ä', 'ae'
          ),
          'ö', 'oe'
        ),
        'ü', 'ue'
      ),
      '\s+', ' ', 'g'
    )
  );
$$;
