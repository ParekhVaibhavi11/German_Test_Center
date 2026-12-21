-- Add username, mobile, and qualification fields to users for BFF German CBT Sign Up
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS username VARCHAR(80) UNIQUE,
  ADD COLUMN IF NOT EXISTS mobile VARCHAR(30),
  ADD COLUMN IF NOT EXISTS qualification VARCHAR(120);
