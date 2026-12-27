# API Contracts — BFF German CBT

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
  - `POST /api/admin/batches` / `PATCH /api/admin/batches/:id` — create, edit, or archive/restore batch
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
- `POST /api/library/bulk-action` *(admin, teacher)* — executes bulk `publish`, `unpublish`, `archive`, or `update_durations` across selected paper IDs, returning `{ succeeded, failed, summary }`
- `GET /api/library/:id/details` *(admin, teacher)* — Returns paper metadata, corrections, and module `durations` read from package JSONs.
- `PATCH /api/library/:id` *(admin, teacher)*
- `PATCH /api/library/:id/durations` *(admin, teacher)* — Updates `config.json` (`durations`) and each module's `durationMinutes` JSON on disk.
- `POST /api/library/:id/validate` *(admin, teacher)*
- `POST /api/library/:id/publish` *(admin, teacher)*
- `POST /api/library/:id/unpublish` *(admin, teacher)*
- `POST /api/library/:id/archive` *(admin, teacher)*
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

## Notifications (`/api/notifications` — `requireAuth`)
- `GET /api/notifications` — Returns role-scoped notifications (`is_read`, `unreadCount`) for students/teachers, or all sent notifications for admin.
- `POST /api/notifications` *(admin)* — Creates a notification (`title`, `message`, `targetRole`: `'student' | 'teacher' | 'all'`).
- `POST /api/notifications/:id/read` — Marks a notification as read for the current user.
- `POST /api/notifications/read-all` — Marks all notifications for the current user's role as read.
- `DELETE /api/notifications/:id` *(admin)* — Deletes a notification.

## Attempt Revisions (`/api/attempts/:attemptId/revision` — `requireAuth` + `requireRole('student')`)
- `GET /api/attempts/:attemptId/revision` — Returns original `attempt` and non-destructive `revision` copy (`revised_responses_json`, `revealed_questions_json`, `revised_score`, `revised_max`).
- `POST /api/attempts/:attemptId/revision/reveal` — Marks `{ module, questionId }` as revealed and locks further revision for that question.
- `PUT /api/attempts/:attemptId/revision` — Saves `{ module, responses, revisedScore, revisedMax }` to `attempt_revisions`, rejecting edits to revealed questions and leaving original `attempts` untouched.
