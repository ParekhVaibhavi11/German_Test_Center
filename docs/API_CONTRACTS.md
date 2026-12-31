# API Contracts — BFF German CBT

## Module 5 · Attempt papers and scoring

Approved students may supply targetModule for single-module practice. Full practice and exams use the configured order. GET /attempts/{attemptId}/paper returns authorized paper data and questionIds. Completed attempts add reviewRows. Students receive only solutions they explicitly revealed on that attempt. Authorized staff retain their grading access.

POST /attempts/{attemptId}/submit-module accepts module and responses. The API ignores supplied score, maxScore and isFinal. An unknown objective question returns 400. A submission out of sequence returns 409. PUT /attempts/{attemptId}/revision accepts module and responses. Revision reads and writes return attempt, revision and rows. Revealed and originally correct questions are locked.

## Module 4 library validation - 2026-12-28

Validation retains passed, errors and modules. Module count now reports numbered
objective inputs or writing tasks from declared modules. Catalog IDs, module files,
durations, local media and keys are checked before publication. Draft uploads use
the assigned catalog ID instead of the temporary staging folder. Validation failure
prevents single or bulk publication. Existing routes and database schema are unchanged.

## Module 3 scheduled attempts - 2026-12-28

Both API prefixes validate POST /attempts/start. Supply paperId and mode. Exam mode
(default) requires a positive sessionId. Practice accepts an omitted or null sessionId.
Invalid payloads return 400. Only approved student members of the assigned batch can
start or resume the matching scheduled paper. An access mismatch returns 403 and a
closed, cancelled, completed or conflicting session returns 409. A new start returns
201 and a resume returns 200 with attempt and resumed.

POST /attempts/{attemptId}/submit-module validates parameters and body. Only the
owning student may submit a scheduled module. Repeating the same module and answers
returns the stored attempt without changing scores or timestamps. Different answers
for an already submitted module return 409.

## Module 1 portal access ? 2026-12-27

Both /api and /api/v1 enforce current approved status on admin, teacher, student, library, notifications, sessions and attempts before existing role restrictions. Missing or invalid credentials return 401. An authenticated account without approved status receives 403 with error Account pending admin approval. Approved users still require the endpoint role and resource permissions.

Auth routes retain their existing contracts. Login may issue a token for account status access before approval. GET/PATCH /auth/me and POST /auth/change-password remain authenticated account operations. Verification, reset and staff OTP behavior are preserved.


All endpoints are prefixed with `/api` and mounted in `backend/src/app.js`. JSON request/response bodies unless noted (multipart upload, binary asset stream).

Auth, admin, teacher, student, session, attempt, notification and library JSON responses use `Cache-Control: no-store` under both `/api` and `/api/v1`. Reads ignore concrete validators from previously cached JSON. Authenticated library assets use private revalidation and retain ETag and Last-Modified support.

## Health
- `GET /api/health` — Returns `{ status: 'ok', db: 'connected', timestamp }` or `500`.

## Auth (`/api/auth`)
- `POST /api/auth/signup/send-otp` — Validate signup payload, send 6-digit email OTP, and return signed `signupToken` (account is not created until OTP is verified).
- `POST /api/auth/signup/complete` — Verify `{ signupToken, otp }`, create pending verified user in PostgreSQL, and return JWT + `user`.
- `POST /api/auth/signup` — Register new user (sends OTP).
- `POST /api/auth/verify-otp` — Verify email OTP.
- `POST /api/auth/resend-otp` — Resend 6-digit OTP.
- `POST /api/auth/login` — Authenticate with `identifier` + `password`; returns JWT + `user` (approved `teacher`/`admin` accounts require 6-digit email OTP `needsVerification: true`; approved `student` accounts log in directly without email OTP).
- `POST /api/auth/forgot-password` — Request password reset OTP.
- `POST /api/auth/reset-password` — Reset password using OTP.
- `GET /api/auth/me` *(requireAuth)* — Returns current authenticated `user`.

## Admin (`/api/admin` — `requireAuth` + `requireRole('admin')`)
- **Users:**
  - `GET /api/admin/users`
  - `POST /api/admin/users` — validates `name`, `email`, `username`, 10-digit `mobile`, `password`, `branchId`, and optional `courseLevel` (`'A1' | 'A2' | 'B1' | null`)
  - `POST /api/admin/users/parse-file` — parses uploaded `.csv`/`.xlsx`/`.xls` (`multipart/form-data`) into normalized user rows for preview
  - `POST /api/admin/users/bulk` — bulk imports up to 500 users (`{ users, defaultBranchId, defaultCourseLevel, defaultPassword }`), returning `{ created, failed, summary }`
  - `PATCH /api/admin/users/:id` — validates `name`, `username`, `email`, `mobile` (10 digits), `role`, `status`, and `courseLevel` (`'A1' | 'A2' | 'B1' | null`); requires `roleChangeReason` (min 5 chars, admin-only) when switching between `student` and `teacher`, and requires `batchChangeReason` (min 5 chars) when changing `batchIds` (notifies the user and affected teachers)
  - `PATCH /api/admin/users/:id/status` — accepts optional `role` (`'student' | 'teacher' | 'admin'`) and `courseLevel` (`'A1' | 'A2' | 'B1' | null`) when approving pending users
  - `PATCH /api/admin/users/:id/role`
  - `POST /api/admin/users/bulk-action` — executes bulk `approve`, `reject`, `assign_batches` (with notification `reason`), or `set_course` across selected user IDs, returning `{ succeeded, failed, summary }`
- **Batches & Branches:**
  - `GET /api/admin/branches` — list active branches
  - `GET /api/admin/courses/levels` — list dynamic course levels from catalog
  - `GET /api/admin/batches` — paginated batches with `search`, `branchId`, `level`, `status`, `summary` (`totalBatches`, `activeBatches`, `uniqueStudents`, `uniqueTeachers`)
  - `GET /api/admin/batches/:id` — full batch details, enabled courses, schedules, members with assigned levels & other batches, and audit activity
  - `POST /api/admin/batches` / `PATCH /api/admin/batches/:id` / `DELETE /api/admin/batches/:id` — create, edit, archive/restore, or permanently delete a batch (removes assigned student/teacher memberships and cascades schedules/exam sessions while preserving attempt history)
  - `PUT /api/admin/batches/:id/courses` — update enabled course levels
  - `POST /api/admin/batches/:id/schedules` / `DELETE /api/admin/batches/:id/schedules/:scheduleId` — manage schedule slots with conflict detection
  - `POST /api/admin/batches/:id/members` / `POST /api/admin/batches/:id/members/bulk` — single & bulk assignment with branch, capacity, course, and schedule conflict validation
  - `PATCH /api/admin/batches/:id/members/:userId/courses` / `DELETE /api/admin/batches/:id/members/:userId` — update member levels or remove membership (preserves exam history)
- **Categories:**
  - `GET /api/admin/categories`
  - `POST /api/admin/categories`
  - `PATCH /api/admin/categories/:id`
  - `DELETE /api/admin/categories/:id`
  - `PUT /api/admin/categories/:id/tests`
- **Upload:**
  - `POST /api/admin/upload-test` *(multipart via `multer`)*

## Library (`/api/library` — `requireAuth`)
- `GET /api/library/categories` returns categories, optionally filtered by level.
- `GET /api/library` returns papers with detected modules and status counts. Student lists include `allowedLevels`. No eligible levels yields an empty list without counts.
- `GET /api/library/:id/bundle` returns the paper, config, available modules, module data and answers, and corrections. Students need a published paper at an eligible level or student membership in a batch with an active, non-cancelled session for that paper. A supported individual level takes precedence over active batch levels.
- `POST /api/library/bulk-action` *(admin, teacher)* — executes bulk `publish`, `unpublish`, `archive`, `unarchive`, `delete` *(admin only)*, or `update_durations` across selected paper IDs, returning `{ succeeded, failed, summary }`
- `GET /api/library/:id/details` *(admin, teacher)* — Returns paper metadata, corrections, and module `durations` read from package JSONs.
- `PATCH /api/library/:id` *(admin, teacher)*
- `PATCH /api/library/:id/durations` *(admin, teacher)* — Updates `config.json` (`durations`) and each module's `durationMinutes` JSON on disk.
- `POST /api/library/:id/validate` *(admin, teacher)*
- `POST /api/library/:id/publish` *(admin, teacher)*
- `POST /api/library/:id/unpublish` *(admin, teacher)*
- `POST /api/library/:id/archive` *(admin, teacher)*
- `POST /api/library/:id/unarchive` *(admin, teacher)* — moves an archived paper back to `draft`
- `DELETE /api/library/:id` *(admin)* — permanently deletes a `draft` or `archived` paper with no `exam_sessions` or `attempts` history
- `GET /api/library/:id/questions/:module` *(admin, teacher)*
- `PUT /api/library/:id/questions/:module/:questionId` *(admin, teacher)*
- `GET /api/library/:id/bundle/:module` *(admin, teacher)*
- `GET /api/library/:id/assets/*` — Streams media assets.
- `PUT /api/library/:id/sections/:module` *(admin, teacher)*
- `PUT /api/library/:id/corrections/:module/:questionId` *(admin, teacher)*
- `DELETE /api/library/:id/corrections/:module/:questionId` *(admin, teacher)*

## Teacher (`/api/teacher` — `requireAuth` + `requireRole('teacher')`)
- `GET /api/teacher/batches` — Assigned batches with `student_count` & timing.
- `GET /api/teacher/students` — Roster of students in assigned batches (optional `?batchId=` filter).

## Student (`/api/student` — `requireAuth` + `requireRole('student')`)
- `GET /api/student/courses` — Enrolled batches/courses with `effective_level` (`course_level` priority over `batch_level`), `student_count`, `published_test_count`, `upcoming_exam_count`, `teachers[]`, and timing.

## Socket.IO Events
- Not implemented yet. Real-time sync currently planned as fetch-on-mount / window focus refresh until push updates are approved.

## Notifications (`/api/notifications` — `requireAuth`, `requireApproved`)
- `GET /api/notifications` — Returns role-scoped inbox `notifications` (`is_read`, `is_confirmed`, `severity`, `category`, `requires_confirmation`, `unreadCount`) for all roles, plus `sent` announcements for `admin` and `teacher`.
- `POST /api/notifications` *(admin, teacher)* — Creates an announcement (`title`, `message`, `targetRole`: `'student' | 'teacher' | 'all'`, optional `severity`: `'info' | 'warning' | 'critical' | 'success'`, optional `category`, optional `requiresConfirmation`).
- `POST /api/notifications/:id/read` — Marks a notification as read for the current user.
- `POST /api/notifications/read-all` — Marks all inbox notifications for the current user as read.
- `POST /api/notifications/:id/dismiss` — Dismisses (`Clear`) a notification for the current user only.
- `POST /api/notifications/dismiss-all` — Dismisses (`Clear all`) all inbox notifications for the current user.
- `POST /api/notifications/:id/confirm` — Confirms and marks read a notification requiring confirmation.
- `DELETE /api/notifications/:id` *(admin, or sender teacher)* — Permanently deletes an announcement.

## Attempt Revisions (`/api/attempts/:attemptId/revision` — `requireAuth` + `requireRole('student')`)
All three operations require the approved student owner and an attempt in submitted, pending_review or graded status. Practice and scheduled exams follow the same rules regardless of session dates or repeat assignments. Reading a revision without its historical snapshot returns 404.
- `GET /api/attempts/:attemptId/revision` — Returns original `attempt` and non-destructive `revision` copy (`revised_responses_json`, `revealed_questions_json`, `revised_score`, `revised_max`).
- `POST /api/attempts/:attemptId/revision/reveal` — Marks `{ module, questionId }` as revealed and locks further revision for that question.
- `PUT /api/attempts/:attemptId/revision` — Saves `{ module, responses, revisedScore, revisedMax }` to `attempt_revisions`, rejecting edits to revealed questions and leaving original `attempts` untouched.
