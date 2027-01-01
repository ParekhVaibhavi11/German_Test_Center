# Database Schema — BFF German CBT

Raw PostgreSQL managed via sequential SQL migrations in `backend/db/migrations/`.

## Module 2 migration verification

The runner checks out one client for the entire run and holds advisory lock
`(72841, 2)` while reading the ledger and applying pending files. Each migration
and its ledger entry share a transaction. Failures roll back before the client
is released. Imported runners never connect or execute automatically.

Run `npm run test:migrations` from the project root with MIGRATION_TEST_URL set
to a disposable server with CREATE DATABASE permission. The verifier creates a
unique database and drops only that database in cleanup. PostgreSQL 18 verified
all 20 migrations, concurrent runners, repeat execution, retained fixture data,
DDL/ledger rollback, retry, and non-overwriting administrator setup. No existing
application database was accessed.

## Attempt paper storage

Migration 018 adds attempt_papers with one private JSONB bundle per attempt. Deleting the attempt cascades to this table. Exclude bundles from ordinary result queries, logs and student exports. Existing completed attempts are not backfilled.

## Migrations

| File | Purpose |
| --- | --- |
| `001_init.sql` | Core tables (`users`, `otp_tokens`, `batches`, `batch_members`, `test_categories`, `tests`, `exam_sessions`, `attempts`) + default A1/A2 categories |
| `002_user_profile_fields.sql` | Additional user profile fields |
| `003_user_manage_fields.sql` | Additional admin user management fields |
| `004_batch_timing.sql` | Batch timing/schedule columns |
| `005_test_papers_hybrid.sql` | `test_papers`, `question_corrections`, plus `paper_id` FKs on `exam_sessions` and `attempts` |
| `006_flexible_levels.sql` | Flexible level constraints |
| `007_exam_sessions.sql` | Session status, creator, timestamps and lookup indexes |
| `008_attempt_warnings.sql` | Attempt warning count and events |
| `009_attempts_nullable_test_id.sql` | Hybrid-paper attempts without a legacy test ID |
| `010_user_course_level.sql` | Optional `users.course_level` (`A1` \| `A2`) for individual student course priority |
| `011_notifications.sql` | `notifications` and `notification_reads` tables for admin-to-student/teacher announcements |
| `012_add_b1_level.sql` | Expands `users.course_level` check to `('A1', 'A2', 'B1')` and seeds default `B1` categories |
| `013_role_change_reason.sql` | Admin-only `role_change_reason`, `role_changed_at`, and `role_changed_by` columns on `users` |
| `014_user_targeted_notifications.sql` | Nullable `notifications.target_user_id` column + partial index for user-targeted notifications |
| `015_batch_management_redesign.sql` | `branches`, `teacher_branches`, `batch_courses`, `batch_member_courses`, `batch_schedules`, `batch_audit_logs`, plus `users.branch_id` and `batches.branch_id/capacity/status/archived_at` |
| `016_attempt_revisions.sql` | `attempt_revisions` table storing non-destructive student revision answers, revealed question locks, and revised scores |
| `017_notification_enhancements.sql` | Adds `severity`, `category`, and `requires_confirmation` to `notifications`, plus nullable `read_at`, `dismissed_at`, and `confirmed_at` on `notification_reads` |
| `018_attempt_papers.sql` | Private paper JSON and grading data for each attempt |
| `019_german_search_normalization.sql` | German search normalization |
| `019_paper_versioning_and_immutability.sql` | Permanent paper IDs, content versions and publication constraints |
| `020_allow_metadata_edit_on_published_papers.sql` | Allows metadata edits on published papers |
| `021_search_ignore_hyphens_and_spaces.sql` | Search normalization ignoring hyphens and spaces |
| `022_allow_paper_lifecycle_transitions.sql` | Updates `immutable_published_paper()` trigger so published papers can unpublish to `draft`, archived papers can unarchive to `draft` or re-publish to `published`, and non-published papers can be deleted |
| `023_notification_targeting_and_expiry.sql` | Adds `target_roles TEXT[]` and `expires_at TIMESTAMPTZ` to `notifications` |
| `024_allow_audio_seconds_metadata.sql` | Allows `audio_seconds` metadata updates/backfills on published and archived papers |
| `025_notification_session_id.sql` | Adds nullable `session_id` (`REFERENCES exam_sessions(id) ON DELETE CASCADE`) and index to `notifications` |
| `028_protect_library_relationships.sql` | Enforces `ON DELETE RESTRICT` & `NOT NULL` on `exam_sessions.paper_id` and `attempts.paper_id`, `chk_published_paper_validated`, and usage-aware unpublish/delete protection in `immutable_published_paper()` |
| `029_paper_usage_mode.sql` | Adds `test_papers.usage_mode` (`practice` \| `exam`) and backfills practice papers |
| `030_drop_legacy_tests.sql` | Drops legacy `tests` table and `exam_sessions.test_id` / `attempts.test_id` columns |
| `031_user_course_levels.sql` | Adds `users.course_levels` (`TEXT[]`) for multi-level student course priority while keeping `users.course_level` synced |
| `032_notification_target_batches.sql` | Adds nullable `notifications.target_batch_ids` (`INTEGER[]`) and GIN index for batch-scoped student announcements |

The runner identifies applied migrations by full filename. Preserve both 019 names.
Use 026 for the next migration. Database scripts live in `backend/scripts/db/`.

## Core Tables (Verified from `001_init.sql` & `005_test_papers_hybrid.sql`)

### `users`
- `id` (SERIAL PK), `name`, `email` (UNIQUE), `password_hash`
- `role` (`student` | `teacher` | `admin`, default `student`), `course_level` (`A1` | `A2` | `B1` | NULL), `course_levels` (`TEXT[]`, default `ARRAY[]::TEXT[]`)
- `status` (`pending` | `approved` | `rejected`, default `pending`)
- `is_verified` (BOOLEAN), `created_at`, `updated_at`
- `role_change_reason`, `role_changed_at`, `role_changed_by` (admin-only audit fields for `student ↔ teacher` role changes)
- *(Additional profile/manage columns added in migrations `002`–`003`)*

### `otp_tokens`
- `id` (SERIAL PK), `user_id` (FK → `users.id` CASCADE)
- `purpose` (`email_verification` | `password_reset`)
- `otp_hash`, `expires_at`, `used_at`, `created_at`

### `batches`
- `id` (SERIAL PK), `name`, `level`, `description`, `is_active`, `created_at`
- *(Timing columns added in `004_batch_timing.sql`)*

### `batch_members`
- Composite PK: `(batch_id, user_id)`
- `batch_id` (FK → `batches.id` CASCADE), `user_id` (FK → `users.id` CASCADE)
- `member_role` (`student` | `teacher`), `assigned_at`

### `test_categories`
- `id` (SERIAL PK), `level`, `name`, `slug`, `created_at`
- UNIQUE `(level, slug)`

### `test_papers` (Canonical Active Model — Hybrid Storage)
- `test_papers` is the **single canonical model** for all active test papers, exam sessions, student attempts, and question corrections.
- `id` (VARCHAR(120) PK), `paper_uid` (VARCHAR(120) NOT NULL), `content_version` (INTEGER DEFAULT 1), `name`, `level`, `category_id` (FK → `test_categories.id`), `usage_mode` (`practice` | `exam`)
- `status` (`draft` | `published` | `archived`), `published_at`
- `package_hash`, `audio_seconds`, `validation` (JSONB), `source_metadata` (JSONB), `replaces_test_id` (self-FK)
- `created_by` (FK → `users.id`), `created_at`, `updated_at`

### `question_corrections`
- `id` (SERIAL PK), `test_id` (FK → `test_papers.id` CASCADE), `module`, `question_id`
- `correction_json` (JSONB), `updated_by` (FK → `users.id`), `updated_at`
- UNIQUE `(test_id, module, question_id)`

### `exam_sessions`
- `id` (SERIAL PK), `paper_id` (NOT NULL FK → `test_papers.id` RESTRICT), `batch_id` (FK → `batches.id`)
- `title`, `start_time`, `end_time`, `duration_minutes`, `status` (`scheduled` | `cancelled`), `is_active`, `created_by`, `created_at`, `updated_at`

### `attempts`
- `id` (SERIAL PK), `user_id` (FK → `users.id`), `paper_id` (NOT NULL FK → `test_papers.id` RESTRICT), `session_id` (FK → `exam_sessions.id`)
- `mode` (`exam` | `practice`), `status` (`in_progress` | `submitted` | `pending_review` | `graded`)
- `responses_json`, `objective_score`, `objective_max`, `writing_score`, `writing_max`, `writing_feedback`
- `graded_by` (FK → `users.id`), `graded_at`, `started_at`, `submitted_at`

### Additional Core Tables (`011`–`023`)
- `branches`, `teacher_branches`, `batch_courses`, `batch_member_courses`, `batch_schedules`, `batch_audit_logs` (`015_batch_management_redesign.sql`)
- `attempt_papers` (`018_attempt_papers.sql`) — private per-attempt paper JSONB bundle
- `attempt_revisions` (`016_attempt_revisions.sql`) — non-destructive student revision answers, revealed question locks, and revised scores
- `notifications`, `notification_reads` (`011`, `014`, `017`, `023`) — role/user-targeted announcements with severity, confirmation, expiry, and read/dismiss tracking

## Relationships Overview

```
users 1──* otp_tokens
users *──* batches (via batch_members)
batches 1──* exam_sessions
test_categories 1──* test_papers
test_papers 1──* question_corrections
test_papers 1──* exam_sessions (paper_id)
test_papers 1──* attempts (paper_id)
users 1──* attempts
exam_sessions 1──* attempts
```

## Migration Strategy

- Add new numbered `.sql` files in `backend/db/migrations/` (never edit already-applied migrations).
- Run `npm run migrate` inside `backend/`.
