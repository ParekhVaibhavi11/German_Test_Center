-- Admin-only role change audit reason on users (student <-> teacher)
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS role_change_reason TEXT,
  ADD COLUMN IF NOT EXISTS role_changed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS role_changed_by INTEGER REFERENCES users(id) ON DELETE SET NULL;
