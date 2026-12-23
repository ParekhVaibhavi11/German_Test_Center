-- 015_batch_management_redesign.sql
-- Normalized branches, multi-course batch support, structured schedules, and batch audit logs

CREATE TABLE IF NOT EXISTS branches (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  code VARCHAR(20) UNIQUE NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO branches (name, code)
VALUES
  ('Nadiad', 'NDD'),
  ('Anand', 'AND'),
  ('Ahmedabad', 'AMD'),
  ('Vadodara', 'BRC')
ON CONFLICT (name) DO NOTHING;

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS branch_id INTEGER REFERENCES branches(id) ON DELETE SET NULL;

-- Backfill existing users to default branch (Nadiad) if NULL
UPDATE users
SET branch_id = (SELECT id FROM branches WHERE code = 'NDD' LIMIT 1)
WHERE branch_id IS NULL;

CREATE TABLE IF NOT EXISTS teacher_branches (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  branch_id INTEGER NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, branch_id)
);

-- Authorize existing teachers for default branch (and all active branches so existing setups work seamlessly)
INSERT INTO teacher_branches (user_id, branch_id)
SELECT u.id, b.id
FROM users u
CROSS JOIN branches b
WHERE u.role = 'teacher'
ON CONFLICT (user_id, branch_id) DO NOTHING;

ALTER TABLE batches
  ADD COLUMN IF NOT EXISTS branch_id INTEGER REFERENCES branches(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS capacity INTEGER CHECK (capacity IS NULL OR capacity > 0),
  ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

UPDATE batches
SET branch_id = COALESCE(branch_id, (SELECT id FROM branches WHERE code = 'NDD' LIMIT 1)),
    status = CASE WHEN is_active = FALSE THEN 'archived' ELSE 'active' END;

CREATE TABLE IF NOT EXISTS batch_courses (
  batch_id INTEGER NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
  level VARCHAR(20) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (batch_id, level)
);

-- Backfill enabled courses from legacy batches.level
INSERT INTO batch_courses (batch_id, level)
SELECT id, UPPER(TRIM(level))
FROM batches
WHERE level IS NOT NULL AND TRIM(level) <> ''
ON CONFLICT (batch_id, level) DO NOTHING;

CREATE TABLE IF NOT EXISTS batch_member_courses (
  batch_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  level VARCHAR(20) NOT NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (batch_id, user_id, level),
  FOREIGN KEY (batch_id, user_id) REFERENCES batch_members(batch_id, user_id) ON DELETE CASCADE,
  FOREIGN KEY (batch_id, level) REFERENCES batch_courses(batch_id, level) ON DELETE CASCADE
);

-- Backfill member course levels from user's course_level or batch's primary level
INSERT INTO batch_member_courses (batch_id, user_id, level)
SELECT bm.batch_id,
       bm.user_id,
       COALESCE(
         (SELECT bc.level FROM batch_courses bc WHERE bc.batch_id = bm.batch_id AND bc.level = UPPER(TRIM(u.course_level)) LIMIT 1),
         (SELECT bc.level FROM batch_courses bc WHERE bc.batch_id = bm.batch_id ORDER BY bc.level ASC LIMIT 1)
       ) AS level
FROM batch_members bm
JOIN users u ON u.id = bm.user_id
WHERE EXISTS (SELECT 1 FROM batch_courses bc WHERE bc.batch_id = bm.batch_id)
ON CONFLICT (batch_id, user_id, level) DO NOTHING;

CREATE TABLE IF NOT EXISTS batch_schedules (
  id SERIAL PRIMARY KEY,
  batch_id INTEGER NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
  level VARCHAR(20) NOT NULL,
  days_of_week TEXT[] NOT NULL DEFAULT ARRAY['Mon','Tue','Wed','Thu','Fri']::TEXT[],
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_time > start_time),
  FOREIGN KEY (batch_id, level) REFERENCES batch_courses(batch_id, level) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_batch_schedules_batch_level
  ON batch_schedules (batch_id, level);

CREATE TABLE IF NOT EXISTS batch_audit_logs (
  id SERIAL PRIMARY KEY,
  batch_id INTEGER NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
  actor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action VARCHAR(60) NOT NULL,
  target_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_batch_audit_logs_batch_created
  ON batch_audit_logs (batch_id, created_at DESC);
