# Development Status — BFF German CBT

## Sender Visibility & Teacher Batch-Scoped Announcements · 2027-01-01

- Applied `backend/db/migrations/032_notification_target_batches.sql` adding `notifications.target_batch_ids` (`INTEGER[]`) for optional batch-level student targeting.
- Updated `notifications.repository.js`, `notifications.service.js`, and `notifications.schema.js` so senders (both admins and teachers) always see their own sent notifications and recipient confirmations (`confirmed_count`, `confirmed_by`) in Inbox even when their own role is not targeted, and teachers can target either all students or specific assigned batches.
- Updated `NewAnnouncementModal.jsx` (adding **Student Scope**: *All students* vs. *My batch students* for teachers) and `NotificationsPage.jsx` (showing sender confirmations in Inbox without prompting the sender to confirm untargeted broadcasts).

## Real-Time Notification Stream (SSE) · 2027-01-01

- Added `backend/src/features/notifications/services/notificationStream.js` and `GET /api/notifications/stream` (`notifications.routes.js`, `notifications.controller.js`) to push `notifications_changed` events to matching connected users/roles in real time.
- Emitted `publishNotificationEvent` from `notifications.service.js` and `users.service.js` on announcement creation, exam/session changes, confirmations, dismissals, deletions, and batch assignment updates.
- Added `subscribeNotificationStream` in `frontend/src/pages/notifications/api/notificationsApi.js` (using `fetch` streaming with `Authorization: Bearer` + auto-reconnect) and wired it into `PortalNavbarActions.jsx` so new notifications and confirmations appear immediately without refreshing.

## Notification Clear Restrictions & Scoped Staff Removal · 2027-01-01

- Hid **Clear all** and per-item **×** clear buttons for `student` users in `frontend/src/components/common/PortalNavbarActions.jsx`, aligning the bell dropdown with `NotificationsPage.jsx` and backend `403` enforcement.
- Added `POST /api/notifications/:id/dismiss-students` and `scope` (`'me' | 'students' | 'all'`) on `POST /api/notifications/dismiss-all` in `notifications.routes.js`, `notifications.controller.js`, `notifications.service.js`, `notifications.repository.js`, and `notifications.schema.js`.
- Updated `PortalNavbarActions.jsx`, `NotificationsPage.jsx`, `RemoveNotificationModal.jsx`, and `notificationsApi.js` so teachers and admins can choose **Remove for me only**, **Remove from students**, or **Remove for everyone (All)** with an **Apply** confirmation step, updating UI state immediately without refresh.
- Updated `listSentNotifications` (`notifications.repository.js`) and `NotificationsPage.jsx` (**Sent** tab) to return and display `confirmed_count` and the `confirmed_by` recipient list (`name`, `role`, `confirmed_at`) when `requires_confirmation` is enabled.

## Course Priority Conflict Detection & Resolution · 2027-01-01

- Added `coursePriority` (`'student' | 'batch'`) support to `users.service.js` / `users.repository.js` (`bulkUserAction` `assign_batches`) and `batches.service.js` / `batches.schema.js` (`assignBatchMember`, `bulkAssignBatchMembers`), throwing `409 COURSE_PRIORITY_CONFLICT` when assigning a student whose individual `course_levels` differ from their assigned batch levels without an explicit priority choice.
- Added `enabled_levels` to `batches` in `users.repository.js` (`findUsers`) and `course_level, course_levels` to `batches.repository.js` (`findUserForBatchAssignment`).
- Added `detectCoursePriorityConflict` and `CoursePriorityConflictCard` in `frontend/src/pages/users/components/CourseLevelPills.jsx` and wired them into `UsersPage.jsx` (Manage User confirmation & Bulk Assign Batches), `BatchMembersTab.jsx`, and `BulkAssignModal.jsx`.

## Multi-Select Student Course Levels & Multi-Batch Visibility · 2027-01-01

- Applied `backend/db/migrations/031_user_course_levels.sql` adding `users.course_levels` (`TEXT[]` constrained to `A1 | A2 | B1`, backfilled from `users.course_level`) while keeping `users.course_level` synced to `course_levels[1]`.
- Updated `backend/src/features/library/repositories/library.repository.js` (`getCourseLevels`, `listBatchLevels` querying both `batches.level` and `batch_courses.level`), `library.service.js` (`allowedLevelsFor` giving priority to student `course_levels` and falling back to all active batch levels when empty), and `student.repository.js` (`findCoursesByStudentId`).
- Updated `users.repository.js`, `users.service.js`, `users.schema.js`, `auth.repository.js`, `teacher.repository.js`, and `teacher.schema.js` to accept and return `courseLevels` (`course_levels`) alongside `courseLevel`.
- Added shared `frontend/src/pages/users/components/CourseLevelPills.jsx` and replaced single `<select>` course dropdowns in `CreateUserModal.jsx`, `UsersPage.jsx` (Manage User), and `ManageTeacherStudentModal.jsx` with multi-select pill toggles (`A1`, `A2`, `B1`) plus **Use Batch Level** fallback.

## German Test Library Improvement Plan (Phases 1–10) · 2027-01-01

- **Canonical Model & Legacy Cleanup (Phases 1, 2, 9, 10)**: Documented `test_papers` as the single canonical model in `docs/DATABASE.md`, verified live PostgreSQL + disk integrity (`148` papers, `0` legacy `tests` rows, `0` missing `paper_id` rows, `0` orphans, `0` missing/mismatched hashes), and applied `backend/db/migrations/030_drop_legacy_tests.sql` removing `tests`, `exam_sessions.test_id`, and `attempts.test_id`.
- **DB Integrity & Lifecycle Alignment (Phases 3, 8)**: Applied `backend/db/migrations/028_protect_library_relationships.sql` (`ON DELETE RESTRICT` and `NOT NULL` on `exam_sessions.paper_id` and `attempts.paper_id`, `chk_published_paper_validated`, and usage-aware unpublish/delete guards in `immutable_published_paper()`), and aligned `unpublishPaper` / `bulkLibraryAction` in `library.controller.js` and `PapersTable.jsx`.
- **Usage Classification & Validation (Phases 4, 5)**: Applied `backend/db/migrations/029_paper_usage_mode.sql` (`usage_mode` `'practice' | 'exam'`), updated `library.repository.js`, `library.service.js`, `sessions.service.js`, `upload.controller.js`, `useLibraryList.js`, `LibraryPage.jsx`, and `ScheduleExamModal.jsx` to filter by `usage` independently of `type`, and updated `validatePackage()` (`packageUtils.js`) to validate `config.level` and stamp `checked_at`.
- **Version Management & Staff UI Visibility (Phases 6, 7)**: Updated `library.repository.js` and `library.service.js` to return `session_count`, `attempt_count`, `created_by_name`, `replaces_test_name`, `replacements`, `versions`, and live `package_integrity`, and surfaced them in `PapersTable.jsx` and `PaperDetails.jsx`.

## Exam Schedule Notification Removal After Test Completion · 2027-01-01

- Added migration `backend/db/migrations/025_notification_session_id.sql` (`notifications.session_id` referencing `exam_sessions(id) ON DELETE CASCADE`) and updated `docs/DATABASE.md`.
- Updated `backend/src/features/sessions/services/sessions.service.js` (`scheduleExamSession`, `updateExamSession`, `cancelExamSession`) to attach `sessionId` and `expiresAt` (`endDate.toISOString()`) to exam schedule notifications and replace prior session notifications on reschedule or cancellation.
- Updated `backend/src/features/attempts/services/attempts.service.js` (`saveModule`) to call `dismissSessionNotificationsForUser(existing.session_id, user.id, client)` when a student completes an exam session (`markSubmitted`), hiding the schedule notification immediately for that student.
- Added unit tests for `deleteSessionNotifications` and `dismissSessionNotificationsForUser` in `backend/src/features/notifications/tests/notifications.schema.test.js`.

## Auth & 2FA UI Alignment with IELTS CBT · 2027-01-01

- Included `role` in the `needsVerification` login response in `backend/src/features/auth/services/auth.service.js` and `auth.controller.js`, and tracked `otpRole` in `frontend/src/pages/auth/hooks/useAuthFlow.js` so `VerifyOTPForm.jsx` renders **Admin 2FA** / **Admin OTP** / **Complete Login** for admins, **Staff 2FA** / **Staff OTP** / **Complete Login** for teachers, and **Email Verification** / **6-Digit OTP** / **Verify & Continue** for student signups.
- Updated `AuthPage.jsx`, `ForgotPasswordForm.jsx`, `ResetPasswordForm.jsx`, `VerifyOTPForm.jsx`, `AuthPage.css`, and `OtpInput.css` to place centered status banners between the subtitle and form fields, use a circular `.auth-otp-shield` (`border-radius: 50%`), widen `.otp-digit-box` (`54px`), and increase `.auth-otp-footer` spacing while keeping the compact card layout.

## Student Practice Grid Padding · 2027-01-01

- Added `padding: 20px 22px 24px;` to `.portal-shell .practice-grid` (and `padding-inline: 14px;` at `@media (max-width: 540px)`) in `frontend/src/pages/practice/practice-cards.css` so worksheet cards in `PracticePage.jsx` align with the `.ud-head`, `.ud-tabs`, and `.ud-filters` horizontal padding inside `.ud` instead of sitting flush against the container edges.

## Encrypted Backup & Isolated Restore Verification (FIX-001) · 2026-12-31

- Added `backend/scripts/db/backupUtils.js`, `backend/scripts/db/createBackup.js`, and `backend/scripts/db/verifyBackup.js` (plus `backup:create` and `backup:verify` scripts in root `package.json` and `backend/package.json`) to create AES-256-GCM encrypted backups outside the production repository (`../backups/german-cbt` by default or `--out <dir>`).
- Each backup archives `pg_dump -Fc` (`db/database.dump`), `backend/data/tests/`, `German-tests/`, `backend/assets/`, `backend/data/email-logo.png`, `backend/scripts/db/reports/`, `.env.example` templates, `git-revision.json`, and a SHA-256 `manifest.json`.
- Added `backend/tests/unit/backupUtils.test.js` (`3/3` passed; `npm.cmd --prefix backend test`: `89` passed, `1` skipped, `0` failed; `npm.cmd run lint`: `0` errors) and updated `docs/DATABASE.md` and `docs/SECURITY_TESTING.md`.
- Verified end-to-end backup and isolated restore (`5,159/5,159` manifest files verified; restored isolated DB confirmed `61` users, `105` attempts, `15` attempt_papers, `3` attempt_revisions, `18` exam_sessions, `151` test_papers, `130` package directories, `630` audio files, `2,300` package images, `1` shared image, and `seed-report.json`).

## Preview Section Picker Modal Redesign · 2026-12-31

- Redesigned the Test Library **Preview** module picker modal in `frontend/src/pages/library/LibraryPage.jsx` and `frontend/src/pages/library/LibraryPage.css` (shared by Admin and Teacher portals) to match the IELTS reference: top-right **Close** text button, subtle tinted modal surface, elevated white section cards, and singular/plural item count formatting (`1 item` vs. `N items`).
- Dynamically sized the modal width (`440px`–`780px`) and responsive `.lib-preview-grid[data-cols='1'..'4']` layout so 1, 2, 3, or 4 available sections render in a balanced single row on desktop without orphan cards.

## Dark Listening Start Overlay · 2026-12-31

- Removed the white-card `.cbt-exam .listening-start-*` overrides from `frontend/src/pages/exam/components/audio/listening.css` (keeping white `h2` typography and scroll containment) so `ListeningStartOverlay.jsx` renders with the dark translucent backdrop, white icon/text, and indigo **Play** pill button from `frontend/src/shared/styles/exam.css` across Admin preview, Teacher preview, and Student exam/practice modes.

## Test Package Configs & Index Sync (130 Packages) · 2026-12-31

- Updated `categorySlug` to `"full-test"` in `config.json` and `backend/data/tests/index.json` for `A1 Regular 1–11` and `A1 Fastrack 1–3` (completing 26 A1 `full-test`, 24 A1 `unit-test`, and 10 A1 `worksheet` = 60 A1 packages).
- Added `categorySlug: "unit-test"`, `paperId`, and `testId` to `config.json` for `Unit 1–12`, `A2 Regular 15`, and `A2 Grammar 1–3`, and aligned `config.durations` to module `durationMinutes` in `A2 Regular 15` (`10/20/10/15`) and `A2 Grammar 1–3` (`40/50/50`).
- Added `Unit 1–12`, `A2 Regular 15`, and `A2 Grammar 1–3` to `backend/data/tests/index.json` (`130` total entries: `60` A1 + `70` A2), with all `130/130` packages passing `validatePackage` and UI category checks.
- Synced and published all `130` packages into PostgreSQL via `backend/scripts/db/seedTests.js --source data/tests --include-worksheets --publish` (`130` passed, `0` failed, `16` inserted, `11` updated, `15` versioned, `88` skipped, `42` published) and verified `audio_seconds` via `backfillAudioSeconds.js` (`151` rows checked, `0` missing).

## Non-Worksheet Practice History Cleanup · 2026-12-31

- Added `backend/scripts/db/cleanupNonWorksheetPracticeHistory.js` (with `--dry-run` support) to delete `mode = 'practice'` `attempts` for non-worksheet papers (`Full Test` and `Unit Test`) inside a transaction (`ON DELETE CASCADE` to `attempt_papers`, `attempt_revisions`, and warning logs) while preserving all `Worksheet` practice attempts and all `mode = 'exam'` attempts.
- Executed against PostgreSQL: removed `26` practice attempts (`13` Full Test, `13` Unit Test across `2` students), leaving `0` non-worksheet practice attempts.

## Writing Footer Navigation & Default Exam Start Time · 2026-12-31

- Updated `WritingExam.jsx`, `ExamChrome.jsx` (`ExamFooter`), and `WritingWorkspace.jsx` (`WritingNavigation`) so **Next task →** is rendered as the primary right-side footer button on earlier Writing tasks and converts to **Submit writing** on the final task, removing the duplicate left-side `Next task` button.
- Updated `ScheduleExamModal.jsx` to default `startTime` to the current local date and time (`new Date()`) when scheduling a new exam while preserving `initialSession.start_time` when editing.

## Worksheets-Only Practice, Categories UI Removal & Exam Scheduling Guards · 2026-12-31

- Restricted student library listing (`backend/src/features/library/repositories/library.repository.js`) and practice access (`accessiblePaper` in `library.service.js`) to `published` worksheets (`tc.slug IN ('worksheet', 'b1-worksheet')`), keeping full tests and unit tests accessible only via scheduled exam assignments.
- Added `assertSchedulablePaper` in `backend/src/features/sessions/services/sessions.service.js` (backed by `findPaperById` in `sessions.repository.js` joining `test_categories`) to reject `draft`, `archived`, and `worksheet` papers when scheduling or updating exam sessions.
- Removed the **Categories** admin page and navigation entry (`adminNavigation.js`, `AdminPortal.jsx`, deleted `CategoriesPage.jsx` and `categoriesApi.js`, unmounted `/api/admin/categories` from `admin.routes.js`), and relabeled the 3 fixed test types (`Full Test`, `Unit Test`, `Worksheet`) as **Test Type** / **Type** in `LibraryPage.jsx`, `PapersTable.jsx`, and `PaperDetails.jsx`.
- Simplified `frontend/src/pages/practice/PracticePage.jsx` and `PaperCard.jsx` to display published worksheets directly without category filters or category grouping, and updated `ScheduleExamModal.jsx` to remove the **Upload new package** tab and filter selectable papers to `published` non-worksheets.
- Updated the **Type** filter in `LibraryPage.jsx`, `useLibraryList.js`, and `library.repository.js` (`type` param) to display and filter by **Full Test**, **Unit Test**, and **Worksheet** directly without per-level prefixes.

## Exam Schedule & Update Notifications · 2026-12-31

- Updated `scheduleExamSession`, `updateExamSession`, and `cancelExamSession` in `backend/src/features/sessions/services/sessions.service.js` to broadcast a notification (`targetRole: 'all'`, `targetRoles: ['admin', 'teacher', 'student']`, `category: 'exam'`) via `sendNotification` whenever an exam is scheduled, updated, or cancelled by a teacher or admin.
- Added `buildExamScheduleNotification` formatting the test title, batch name, `Asia/Kolkata` date and time, and duration; added unit tests in `backend/src/features/sessions/tests/sessions.schema.test.js`.

## Admin Batch Deletion · 2026-12-31

- Added `DELETE /api/admin/batches/:id` (`deleteBatch` / `deleteExistingBatch`) in `backend/src/features/batches/` to remove all assigned student and teacher memberships from `batch_members` and delete the batch inside a transaction (cascading courses, schedules, audit logs, and exam sessions while preserving historical `attempts` via `ON DELETE SET NULL`).
- Added `batchesApi.deleteBatch` and **Delete batch** actions with confirmation modals (showing assigned student/teacher removal warnings) in `frontend/src/pages/batches/BatchesPage.jsx` (`RowMenu`) and `frontend/src/pages/batches/BatchDetailsPage.jsx`.

## Remove Teacher User Creation · 2026-12-31

- Removed the **Create user** button and `CreateUserModal` usage from `frontend/src/pages/users/TeacherStudentsPage.jsx`, removed `createStudent` from `frontend/src/pages/users/api/usersApi.js`, and simplified `frontend/src/pages/users/components/CreateUserModal.jsx` to admin-only.
- Removed `POST /api/teacher/students` (`createTeacherStudent`, `createStudentForTeacher`, `createTeacherStudentSchema`) from `backend/src/features/teacher/`.

## Create User / Student Modal Input Fix · 2026-12-31

- Fixed `frontend/src/pages/users/components/CreateUserModal.jsx` resetting `form` on every keystroke: replaced inline `[]` default props (`branches`, `batches`) with a stable `EMPTY_LIST` reference and gated full form reset on `isOpen` transitioning from `false` to `true` (`wasOpenRef`), while filling empty `branchId`/`batchId` defaults if options load asynchronously.

## A2 Regular 5–14 Validation, Writing Fixes, Seeding & A1 Prefixing · 2026-12-31

- Updated `config.json` for `A2 Regular 5`–`14` (`paperId`, `testId`, `categorySlug: "unit-test"`, and aligned `config.durations` to module `durationMinutes` in `A2 Regular 7, 8, 11, 12, 13`); updated `A2 Regular 2/config.json` `id` to `a2-regular-2`.
- Fixed `A2 Regular 5/writing/tasks.json` (`autoEvaluate: true`, `items` with `q: "w1".."w9"`), `A2 Regular 6/writing/tasks.json` (`type: "writingText"` instead of `"structuredWriting"`), and `A2 Regular 7` & `8` `writing/answers.json` (moved `answers` to `sampleAnswers` for manual review).
- Updated `frontend/src/pages/exam/components/writing/WritingPart2.jsx` to render `writingHelp` and `example` when present, and `backend/src/features/scoring/paperValidation.js` to support `task.questions` alongside `task.items`.
- Renamed A1 test folders and `test_papers` rows (`Fastrack 1–3` → `A1 Fastrack 1–3`, `Regular 1–11` → `A1 Regular 1–11`) and updated `backend/data/tests/index.json`.
- Fixed `a2-regular-5` level in `test_papers` (`A1` → `A2`) and seeded `A2 Regular 5–14` as `draft` via `backend/scripts/db/seedTests.js`.

## UI Support for Alternate Choice & Structured Writing JSON · 2026-12-31

- Updated `ChoiceQuestion.jsx` and `correctionEditor.js` to fall back to readable key labels (`Richtig`, `Falsch`, `Ja`, `Nein`, or raw key) when `block.options` values are empty strings.
- Updated `StructuredWritingPart.jsx`, `WritingWorkspace.jsx`, `WritingExam.jsx`, and `WritingReviewPage.jsx` to support `task.questions` (keyed by `item.q ?? item.id`) alongside `task.items`, and object-shaped `task.example` (`{ prompt, answer }`) without altering any JSON files.

## Test Package Upload Permissions & Modal Error Handling · 2026-12-31

- Mounted `POST /api/library/upload-test` in `backend/src/features/library/routes/library.routes.js` (`requireRole('admin', 'teacher')`) and pointed `uploadTestPackage` in `frontend/src/pages/library/api/libraryApi.js` to `/library/upload-test` (keeping `/admin/upload-test` as an alias).
- Updated `handleFolderSelect` and `handleUploadSubmit` in `frontend/src/pages/library/LibraryPage.jsx` to skip `source-files/` and hidden/OS files (`.DS_Store`, `Thumbs.db`, `desktop.ini`, dotfiles) and display upload errors inside the modal (`uploadError`).

## Upload Package Modal Desktop Layout · 2026-12-31

- Widened the **Upload test package** modal in `frontend/src/pages/library/LibraryPage.jsx` (`maxWidth={720}`, `lib-upload-modal`) with a 2-column `.lib-upload-grid` and compact spacing in `LibraryPage.css`, removing vertical scrolling on desktop (`>= 720px`) while retaining scrollability on smaller viewports.

## Test Library Audio Duration & Backfill · 2026-12-31

- Added pure-Node audio duration measurement (`backend/src/features/library/services/audioDuration.js`) that sums `.mp3` and `.wav` durations referenced in `config.json` and `listening/questions.json` (`0` for non-listening packages).
- Wired `audio_seconds` calculation into `upload.controller.js`, `library.controller.js` (`validatePaper`, `publishPaper`, `bulkAction`), and `seedService.js`.
- Added migration `024_allow_audio_seconds_metadata.sql` and `backend/scripts/db/backfillAudioSeconds.js`, and backfilled all `110` papers in PostgreSQL (`65` listening papers measured, `45` non-listening papers).
- Updated `libraryPresentation.js` (`hasListeningModule`, `audioLabel`), `PapersTable.jsx`, and `PaperDetails.jsx` so papers without `listening` display `Not applicable` and listening papers display summed `m:ss` durations.

## Exam Runner Reset Button Removal · 2026-12-31

- Removed the **Reset** button (`ExamFooter`) from `frontend/src/pages/exam/components/toolbar/ExamChrome.jsx` and removed the corresponding `resetOpen` state, `reset()` handlers, and `"Restart module?"` `AttemptConfirmDialog`s from `ExamRunner.jsx` and `WritingExam.jsx`.

## Exam Scheduling 5-Minute Buffer Removal · 2026-12-31

- Removed `MIN_SCHEDULE_LEAD_MS` (`5 * 60 * 1000`) from `backend/src/features/sessions/services/sessions.service.js` (`assertValidScheduleStart`) and `frontend/src/pages/sessions/components/ScheduleExamModal.jsx` (validation check, `min` input constraint, and helper text), allowing immediate/current-minute exam scheduling while still rejecting past times (> 60s old).
- Added unit test in `backend/src/features/sessions/tests/sessions.schema.test.js` covering immediate scheduling and past-time rejection.

## Dead & Duplicate Code Cleanup · 2026-12-30

- Deleted unused `frontend/src/pages/auth/schemas/registration.schema.js`.
- Removed dead/broken `handleConfirmStatusChange` block from `getInitials()` in `frontend/src/pages/users/TeacherStudentsPage.jsx` (resolving 10 ESLint `no-undef` errors), removed unused `lucide-react` imports in `UsersPage.jsx`, and removed 3 unused internal helpers (`manualTaskTitles`, `objectiveModuleReport`, `writingModuleReport`) from `frontend/src/utils/report.js`.
- Removed duplicate `groupPracticeAttempts` from `frontend/src/components/performanceModel.js` and updated `performancePresentation.test.mjs` to import `groupPracticeAttempts` from `historyModel.js`.
- Removed `frontend/src/pages/exam/LegacyHomePage.jsx` (and its exclusive `InteractiveReportModal.jsx` and `TestCard.jsx`) and simplified the `!currentTest[screen]` fallback in `ExamWorkspace.jsx`.
- Removed unused `offset` variables in `backend/src/features/batches/repositories/batches.repository.js` and `backend/src/features/sessions/services/sessions.service.js`.
- Verified `npm.cmd --prefix backend test` (`78` passed, `1` skipped, `0` failed), `npm.cmd --prefix frontend test` (`123/123` passed), `npm.cmd run lint` (`0` errors, `68` warnings; `0` errors / `0` warnings in `backend/`), and `npm.cmd --prefix frontend run build`. Docker CLI was unavailable in this environment; independent `backend/Dockerfile` and `frontend/Dockerfile` boundaries were preserved.

## Backend Cleanup & Documentation Sync · 2026-12-30

- Fixed pre-existing `backend/tests/unit/searchNormalize.test.js` assertions to match migration `021` space/hyphen stripping (`'germana1'`, `'%strasse50\\%%'`).
- Refactored `backend/src/features/categories/` into layered `validators/categories.schema.js`, `repositories/categories.repository.js`, `services/categories.service.js`, `controllers/categories.controller.js`, and `routes/categories.routes.js` using `withTransaction`, `asyncHandler`, and `AppError`.
- Refactored `backend/src/features/users/` (`888`-line controller) into `validators/users.schema.js`, `repositories/users.repository.js`, `services/users.service.js`, thin `controllers/users.controller.js`, and `routes/users.routes.js` with shared `buildBatchChangeSummary` helper.
- Updated stale documentation in `docs/REQUIREMENTS.md`, `docs/DATABASE.md`, `docs/SECURITY_TESTING.md`, and `docs/PENDING_REVIEW.md`.
- Verified `npm.cmd --prefix backend test` (`78` passed, `1` skipped, `0` failed) and `npm.cmd --prefix frontend test` (`123/123` passed).

## Frontend Cleanup & Structuring · 2026-12-30

- Removed unused `zustand` dependency from `frontend/package.json` (and confirmed unused `TestInstructionsPage.jsx`, `trie.js`, and `stores/examStore.js` are absent).
- Moved `ManageTeacherStudentModal.jsx` from `frontend/src/features/users/components/` to `frontend/src/pages/users/components/`, updated `TeacherStudentsPage.jsx`, and removed the orphan `frontend/src/features/` directory.
- Moved `frontend/src/pages/practice-review/reviewMarks.test.mjs` into `frontend/src/pages/practice-review/tests/reviewMarks.test.mjs` to match page test colocation.
- Flattened `frontend/src/shared/styles/legacy/` (`performance-base.css`, `performance-history.css`, `performance-responsive.css`) into `frontend/src/shared/styles/`, updated `performance.css` imports, and updated `frontend/PROJECT_DOCUMENTATION.md`.
- Verified `npm.cmd --prefix frontend test` (`123/123` passed), `npm.cmd --prefix frontend run lint` (0 errors), and `npm.cmd --prefix frontend run build`.

## Phase 8.6 Correction Verification · 2026-12-30

- Added `backend/src/features/library/tests/correctionVerification.test.js` verifying corrections across all A1/A2 objective block types (`choice`, `imageChoice`, `sourceChoice`, `noticeChoice`, `textInput`, `multiTextInput`, `imageGridInputs`, `noteCompletion`, `sentenceGaps`, `imageOrderingDrop`, `imageDialogueRow`, `conversationOrdering` per-line and `sequence`, `dialogueWordBank`, `matching`, `crossword`, plus `wordSearch` guard).
- Fixed `saveCorrection` and `removeCorrection` in `backend/src/features/library/services/library.service.js` to include `answers.wordSearch.question` in `candidateAnswerKey` when running `answerKeyProblems` so modules containing a `wordSearch` block validate cleanly when correcting other questions.
- Scanned all 104 paper packages in `backend/data/tests` (4,440 objective questions) with `extractModuleParts`, `extractPartQuestions`, `getEditorMode`, and `entryToEditorState`: 0 unhandled questions or issues.
- Verified `node --test backend/src/features/library/tests/library.service.test.js backend/src/features/library/tests/correctionVerification.test.js` (`15/15` passed), `npm.cmd --prefix frontend test` (`123/123` passed), and `npm.cmd --prefix frontend run build`.

## Phase 8.5 Correction Comparison, History & Restore Original · 2026-12-30

- Enriched `getCorrections` in `backend/src/features/library/repositories/library.repository.js` with `updated_by_name` and `updated_by_role` via `users` join, and added `answerKeyProblems` conflict validation in `removeCorrection` (`library.service.js`) so restoring one line of a swapped `conversationOrdering` pair cannot leave duplicate positions.
- Added Original vs. Corrected answer comparison with editor/timestamp metadata in `frontend/src/pages/library/components/AnswerCorrectionEditor.jsx`, a collapsible **Correction History** drawer with jump-to-question navigation, and two-step **Restore Original** confirmation in `CorrectQuestionModal.jsx`.
- Verified `node --test backend/src/features/library/tests/library.service.test.js` (`14/14` passed), `npm.cmd --prefix frontend test` (`123/123` passed), and `npm.cmd --prefix frontend run build`.

## Phase 8.4 Validated Correction Persistence · 2026-12-30

- Added `upsertCorrection` and `deleteCorrection` in `backend/src/features/library/repositories/library.repository.js` and `saveCorrection` / `removeCorrection` in `library.service.js`, wired via `asyncHandler` in `library.routes.js` and `library.controller.js`.
- Enforced `writing` and `wordSearch` guards, `marks` preservation on weighted answers, and full `answerKeyProblems` validation against the module's existing corrections before persisting to `question_corrections`.
- Added `validateEditorState` in `frontend/src/pages/library/utils/correctionEditor.js` and wired **Save Correction** in `CorrectQuestionModal.jsx` with inline validation errors, saving state, and immediate local correction state updates.
- Verified with new tests in `backend/src/features/library/tests/library.service.test.js` and `frontend/src/pages/library/tests/correctionEditor.test.mjs`: `npm.cmd --prefix backend test` (`74` passed, `1` skipped, `2` pre-existing failures in `searchNormalize.test.js`), `npm.cmd --prefix frontend test` (`123/123` passed), and `npm.cmd --prefix frontend run build`.

## Phase 8.3 CBT Question Preview & Answer Editors · 2026-12-30

- Added `frontend/src/pages/library/utils/correctionEditor.js` and `frontend/src/pages/library/components/AnswerCorrectionEditor.jsx` supporting all A1/A2 objective types (single/multiple choice, image/source/notice choice, multi-variant text inputs, multi-blank `parts`, `conversationOrdering`, `sequence` reordering, `matching`, `dialogueWordBank`, and a `wordSearch` package-level guard) while preserving `marks`.
- Updated `frontend/src/pages/library/components/CorrectQuestionModal.jsx` and `CorrectQuestionModal.css` to resolve authenticated paper assets via `buildModulePreviewBundle`, render the active question in read-only CBT layout (`QuestionBlock`) with live draft highlighting and a collapsible `PassagePanel` drawer, and show original vs. active answer comparison.
- Added `frontend/src/pages/library/tests/correctionEditor.test.mjs` and verified `npm.cmd --prefix frontend test` (`122/122` passed), `npm.cmd --prefix frontend run build`, and `npm.cmd --prefix backend test` (`73` passed, `1` skipped, `2` pre-existing failures in `searchNormalize.test.js`). Live browser interaction remains to be checked.

## Phase 8.2 Correction Navigation · 2026-12-30

- Added `frontend/src/pages/library/utils/correctionNavigation.js` (`extractModuleParts`, `extractPartQuestions`) aligned with `backend/src/features/scoring/paperSlots.js` to index all A1/A2 objective block types (including nested gaps, matching, ordering, dialogue word banks, crosswords, and `wordSearch`, skipping locked examples) and manual Writing tasks.
- Upgraded `frontend/src/pages/library/components/CorrectQuestionModal.jsx` and `CorrectQuestionModal.css` with three-tier navigation: module tabs (with per-module correction counts), part/task selection pills (with correction dots), question-number buttons (`1`, `2`, `3`, …) with active/corrected states, `Prev`/`Next` stepping across parts, and an active question preview shell.
- Added `frontend/src/pages/library/tests/correctionNavigation.test.mjs` and verified `npm.cmd --prefix frontend test` (`118/118` passed), `npm.cmd --prefix frontend run build`, and `npm.cmd --prefix backend test` (`73` passed, `1` skipped, `2` pre-existing failures in `searchNormalize.test.js`). Live browser interaction remains to be checked.

## Phase 8.1 Correction Popup Shell · 2026-12-30

- Created `frontend/src/pages/library/components/CorrectQuestionModal.jsx` and `CorrectQuestionModal.css` with a large, responsive popup (`min(1080px, 94vw)` on desktop, full-width bottom sheet on mobile), pinned header (`Correct a Question`, paper name/level/status badges, close button), module tabs, section/question overview with recorded-correction indicators, Writing manual-evaluation notice, and sticky footer.
- Added `saveQuestionCorrection` and `deleteQuestionCorrection` helpers in `frontend/src/pages/library/api/libraryApi.js` wired to the existing `/library/:id/corrections/:module/:questionId` endpoints (accessible to both Admin and Teacher).
- Replaced the legacy inline `Edit Sections & Questions` modal in `frontend/src/pages/library/LibraryPage.jsx` with `CorrectQuestionModal`.
- Verified `npm.cmd --prefix frontend test` (`116/116` passed), `npm.cmd --prefix frontend run build` (built with bundle size warning), and `npm.cmd --prefix backend test` (`73` passed, `1` skipped, `2` pre-existing failures in `searchNormalize.test.js`). Live browser interaction remains to be checked.

## Unattempted Student Exam Result Empty View · 2026-12-30

- Updated `frontend/src/pages/exam-results/api/examResultsApi.js` (`buildUnattemptedResult`, `loadResultDetail`), `ExamResultsPage.jsx`, `StudentResultsPage.jsx`, and `StudentPortal.jsx` so opening an unattempted scheduled exam in **Results** returns a synthetic `absent` result object with the student's name and session metadata instead of throwing an error.
- Updated `frontend/src/pages/results/components/ResultDetail.jsx` (`isUnattemptedResult`) and `resultReports.js` to skip fetching paper questions/answer keys (`testService.getTestById`) for unattempted results, display `—` overall with `Not attempted` module cards, keep all module tabs disabled, and render empty overview charts and clean PDF/text reports without any question answers.
- Added `frontend/src/pages/exam-results/tests/unattemptedResult.test.mjs` and updated `performancePresentation.test.mjs`; verified `116/116` frontend tests and production build.

## Phase 7.4 Review verification · 2026-12-30

The HTTP integration test passed against a disposable local PostgreSQL database. Verified scheduled and practice reveals, access restrictions and answer locking. Reopening a practice revision preserved the revised answer and score alongside the unchanged submission. Browser checks in 7.2 and 7.3 used simulated responses.

## Grammar layout · 2026-12-30

Removed the 1120px width limit on single-column Grammar papers. Split layouts retain the Reading panel widths.

## Phase 7.3 Review marks · 2026-12-30

Added per-module original and revised marks, an expandable comparison and an unsaved draft indicator. Four focused tests passed. Checked desktop and phone layouts with simulated revision responses, including a change from 4/15 to 5/15 while the original stayed 2/15. The production build passed with a bundle size warning. Live revision writes were outside this check.

## Phase 7.2 Student review layout · 2026-12-30

Shared the live objective and Writing panels with review. Added compact controls, active-part navigation and read-only Writing responses. Verified all four review modules in Chrome at 1366 × 768 and 390 × 844 with local A1 papers and simulated API responses. Verified live Grammar and Writing inputs in isolation. The frontend build passed with a bundle size warning. Live server revision writes were outside this check. Awaiting review.

## Phase 7.1 Student review access · 2026-12-30

Enabled student review and objective revisions for owned submitted attempts in both modes. Removed session and repeat assignment delays. Kept explicit reveals and immutable original scores. Three isolated service tests and 16 result button render cases passed. Updated the scheduled HTTP integration test, which skipped because MIGRATION_TEST_URL was unset. Phase 7.2 awaits review.

## Phase 6 Grammar and Writing · 2026-12-30

Inspected 58 Grammar and 75 Writing packages. Updated Grammar controls and Writing task navigation, restored the two A2 word-search grids, and displayed supplied letter context and structured closing instructions. Checked representative layouts at 1366 × 768 and 390 × 844 in Chrome. Verified both grids against their source character counts, separate letter drafts, word count and mobile prompt/answer jumps. Production build passed with a bundle size warning. No live submission or grading check. Awaiting review.

## Phase 5 Reading · 2026-12-30

Added an adjustable passage panel, mobile jump links and responsive choice, source and notice cards. Inspected the Reading structures of 61 A1/A2 papers. Checked six representative sections at 1366 × 768 and 390 × 844 in Chrome, including keyboard resizing, mobile navigation and radio selection. The production build passed with a bundle size warning. No live submissions. Awaiting review.

## Phase 4 Listening · 2026-12-30

Updated Listening cards, examples, audio status and responsive picture tasks. Fixed palette navigation for both picture ordering formats. Inspected 48 A1/A2 Listening packages and checked representative sections in local Chrome at 1366 × 768 and 390 × 844. Verified local audio startup and picture placement. The frontend build passed with a bundle size warning. Full audio runs and server submission were outside this check. Awaiting user review.

## Phase 3 shared exam layout · 2026-12-29

Compacted the header and footer and removed the unused space below listening questions. A1 Unit 2 Listening showed three full answer fields at 1396 × 785 and two at 390 × 844 before scrolling. Checked layout at 820 and 1024 pixels wide as well. The production build passed with a bundle size warning.

Added a shared attempt toolbar, header, progress navigation and footer for the German exam runners. Paper data and grading are unchanged. Verified the production build, two focused navigation tests and isolated Chrome renders for A1 Full Test 1, A2-unit 3 and A1 Worksheet 4. Checked desktop, mobile and dark tablet views, image loading, answer progress and Next part. Live playback, server submission and fullscreen enforcement were outside the browser check. Phase 4 awaits review.

## Analysis & Practice History Batch Selection Race Fix · 2026-12-29

- Fixed `Cannot read properties of undefined (reading 'id')` in `frontend/src/components/PerformanceBrowse.jsx` and `PortalBrowse.jsx` when selecting a batch or returning to **All batches** in **Analysis** / **Practice history** by tagging fetched rows with their scope (`batches` vs `students:<batchId>`) and treating scope mismatches as loading, plus adding defensive `row?.batch` / `row?.user` guards in `BatchPicker` and `StudentPicker`.

## Live Numeric Counts on Results Batches & Sessions · 2026-12-29

- Updated `backend/src/features/sessions/repositories/sessions.repository.js` (`findBatchesSummary`, `findSessionsByBatch`) to compute real integer `completed_count` and `pending_count` per exam session and `pending_count` + `latest_exam_at` per batch.
- Updated `frontend/src/pages/exam-results/api/examResultsApi.js` and `frontend/src/pages/practice-history/tests/performancePresentation.test.mjs` so **Results** batch and exam session cards display numeric counts (`0`, `1`, `2`, …) instead of `—`.

## Result Question Breakdown, Full-Module Download & Paper JSON Viewer · 2026-12-29

- Added live paper fallback in `backend/src/features/attempts/services/attempts.service.js` (`getAttemptPaper`) and `attempts.repository.js` (`findPaperById`) so attempts without a stored `attempt_papers` snapshot still return paper modules and `reviewRows` instead of `404`.
- Added `backend/src/features/scoring/questionMeta.js` and `frontend/src/utils/questionMeta.js` (`extractQuestionMeta`) and wired `questionText` + `section` into `objectiveRows` (`backend/src/features/scoring/objectiveRows.js`, `frontend/src/utils/objectiveRows.js`) so result tables and section charts populate question prompts across all block types.
- Updated `frontend/src/pages/results/components/QuestionReview.jsx` and `question-review.css` to distinguish `Correct`, `Wrong`, and `Empty` (unanswered) rows, and surfaced paper-loading errors with a **Retry** button in `ResultDetail.jsx`.
- Upgraded `frontend/src/pages/results/components/ResultDetail.jsx`, `resultReports.js`, and `result-detail.css` so **Download / Print PDF** prints all modules with every question and answer, **Text report** (`completeReport`) includes all modules' Q&A rows, writing, and speaking details, and removed all JSON viewer/export controls from the result UI.
- Verified `npm.cmd --prefix frontend test` (`108/108` passed), `npm.cmd --prefix frontend run build`, and `npm.cmd --prefix backend test` (`70` passed, `1` skipped, `2` pre-existing failures in `searchNormalize.test.js`).

## Notification multi-role targeting, student restrictions & expiry lock · 2026-12-29

- Added `backend/db/migrations/023_notification_targeting_and_expiry.sql` (`target_roles TEXT[]`, `expires_at TIMESTAMPTZ`) and updated `backend/src/features/notifications/` (`notifications.schema.js`, `notifications.repository.js`, `notifications.service.js`) so admins and teachers can target any combination of `admin`, `teacher`, and `student` with optional expiry dates.
- Enforced student read/confirm-only behavior (`dismissOne`/`dismissAll` return `403` for students) and expiry protection (notifications with `expires_at` cannot be dismissed/cleared or deleted except by the sender).
- Updated `frontend/src/pages/notifications/components/NewAnnouncementModal.jsx` and `NotificationsPage.jsx` with multi-role checkboxes, optional expiry date picker, student clear/dismiss hiding, and sender-only delete/clear controls for expiring announcements.

## Test library lifecycle, permanent delete & popup result · 2026-12-29

- Updated `backend/db/migrations/022_allow_paper_lifecycle_transitions.sql` (`immutable_published_paper()` trigger) and `backend/src/features/library/controllers/library.controller.js` / `library.routes.js` so `publishPaper` allows `draft` or `archived` papers (with specific `Package validation failed: <reason>` messages), `unpublishPaper` and `unarchivePaper` move papers back to `draft`, and `DELETE /api/library/:id` (plus bulk `delete`, admin-only) permanently deletes `draft`/`archived` papers that have no `exam_sessions` or `attempts` history while blocking direct deletion of `published` papers.
- Updated `frontend/src/pages/library/api/libraryApi.js`, `AdminPortal.jsx`, `PapersTable.jsx`, and `LibraryPage.jsx` to expose status-appropriate actions (`Publish`, `Unpublish`, `Archive`, `Unarchive`, and admin-only `Delete permanently` on non-published papers), hide stale `B1` listings/filters in the UI, remove the separate green `bulkNotice` banner, and show bulk outcomes inside the `Test Library Update Result` modal.

## Phase 2 content review · 2026-12-29

The [Phase 2 review](PHASE_2_CONTENT.md) covers 87 additional A1/A2 papers. All 104 A1/A2 source packages passed dry-run validation. Changes to 30 papers await verification. Three scoring conflicts remain flagged with configured totals preserved. The B1 folders removed from the installed catalog were excluded from both import lists. The database still contains three stale B1 listings. No papers were published during this phase.

## Catalog publication · 2026-12-29

Published 31 drafts and three replacement versions in the configured German database. Verified 107 unique published papers, zero drafts and three archived versions. All 107 passed the bulk publish handler and attempt preparation. Single repeat publication and versioned validation passed. Staff question reads were verified on the three new versions. Six targeted regression tests passed. Browser verification remains outstanding.

## Worksheet corrections · Phase 1 · 2026-12-29

- All 17 previously rejected worksheets passed targeted local validation. Moved 117 responses into manual Writing and synchronized the two local package roots. See [worksheet review](PHASE_1_WORKSHEETS.md) for timing, scoring assumptions, and outstanding source questions.
- Verified the teacher review mapping with synthetic responses. Publication and further phases await review. No live attempt was run.

## Fullscreen & Warning Enforcement on Between-Module Cards — 2026-12-29

- Updated `frontend/src/pages/exam/hooks/useFullscreenEnforcement.js` (`exitOnUnmount`), `ExamRunner.jsx`, `WritingExam.jsx`, and `ExamWorkspace.jsx` so fullscreen stays active across module transitions and exits cleanly on `'result'` or `'select'`.
- Updated `frontend/src/pages/exam/ModuleTransitionPage.jsx` so active-attempt transition cards enforce fullscreen and show `FullscreenLock` (**Warning: Cheating Attempt Detected**, 10s auto-submit countdown) on Esc/tab switch, show a **Home** button (**Leave practice?**) in practice mode, and hide the Back/Home button (**Submit & leave exam?** on back navigation) in exam mode.
- Verified with `npm.cmd --prefix frontend test` (`108/108` passed) and `npm.cmd --prefix frontend run build`.

## Unified 10s Warning Card & Staff Completed-Attempt Warnings — 2026-12-29

- Unified `frontend/src/pages/exam/components/dialogs/FullscreenLock.jsx` and `frontend/src/pages/exam/hooks/useFullscreenEnforcement.js` so both **practice** and **exam** modes show the **Warning: Cheating Attempt Detected** modal (`Warning X of 3` + 10s auto-submit countdown) on fullscreen exit or tab switch.
- Fixed `frontend/src/pages/sessions/components/SessionRoster.jsx` to recognize `submitted`, `pending_review`, and `graded` as completed attempts (restoring the **Submitted** count, **Ended** time, **Results** button, and **Warnings** badges after exam completion), and updated the **Participants** modal in `frontend/src/pages/sessions/ExamSessionsPage.jsx` to show each student's attempt status, `warning_count` badge, and a **View attempts** button.
- Verified with `npm.cmd --prefix frontend test` (`108/108` passed) and `npm.cmd --prefix frontend run build`.

## Fullscreen Warning, Leave/Submit Flows & Roster Warnings — 2026-12-29

- Updated `frontend/src/pages/exam/components/dialogs/FullscreenLock.jsx` and `frontend/src/shared/styles/exam.css` to render the **Warning: Cheating Attempt Detected** modal (`Warning X of 3` + uninterrupted 10s auto-submit countdown via ref-stabilized `onAutoSubmit` in exam mode, or fullscreen-required resume prompt in practice mode).
- Updated `frontend/src/pages/exam/hooks/useFullscreenEnforcement.js` to keep the warning card visible on fullscreen exit until the user clicks resume, plus `AttemptConfirmDialog.jsx`, `ExamRunner.jsx`, and `WritingExam.jsx` so practice mode shows a **Leave practice?** (`Discard and go back`) modal on Home, while exam mode removes the Home button and intercepts back navigation with a **Submit & leave exam?** confirmation.
- Updated `frontend/src/pages/sessions/components/SessionRoster.jsx` to highlight per-student `warning_count` badges and a **Warnings** summary metric for Admin and assigned Teacher views.
- Verified with `npm.cmd --prefix frontend test` (`108/108` passed) and `npm.cmd --prefix frontend run build`.

## Per-Part Listening Audio Overlay — 2026-12-29

- Updated `frontend/src/pages/exam/components/runner/ExamRunner.jsx` to track listening start state per part (`startedListeningKeys` keyed by active part index for `perTaskAudio`, or `'single'` for single-audio tests), so `ListeningStartOverlay` appears for each part that has its own unplayed audio without re-appearing once started/played.
- Updated `frontend/src/pages/exam/components/audio/ListeningStartOverlay.jsx`, `frontend/src/shared/styles/exam.css`, and `frontend/src/shared/styles/parity.css` to match the dark translucent full-screen audio prompt with white headphone icon, notice copy, and indigo **Play** pill button.
- Verified with `npm.cmd --prefix frontend test` (`108/108` passed) and `npm.cmd --prefix frontend run build`.

## Exam Ready to Begin Card & Instruction Page Removal — 2026-12-29

- Removed `TestInstructionsPage` from the exam launch flow in `frontend/src/pages/exam/hooks/useExamFlow.js` and `frontend/src/pages/exam/ExamWorkspace.jsx`; both `practice` and `exam` modes now route through `ModuleTransitionPage` (`screen = 'transition'`) before each module (and between modules in full tests), while Library preview (`isPreview`) remains untouched.
- Redesigned `frontend/src/pages/exam/ModuleTransitionPage.jsx` and `frontend/src/pages/exam/components/exam-presentation.css` (`.ready-*`) with the **Exam Ready to Begin** card showing German CBT module metadata (question/task count, duration, maximum marks), module sequence pills, inline exam start error/retry handling, and a Web Audio API **Headphone Sound Check** (`Play Sample Sound`) on the `listening` card.
- Updated `frontend/src/pages/exam/tests/examFlow.test.mjs` and verified `npm.cmd --prefix frontend test` (`108/108` passed) and `npm.cmd --prefix frontend run build`.

## Student Exam Sessions UI Upgrade — 2026-12-29

- Upgraded `frontend/src/pages/sessions/components/StudentSessions.jsx` with scoped `frontend/src/pages/sessions/components/StudentSessions.css` to use the `.ud` directory shell (`DirectoryTabs` status tabs with live counts, `DirectorySearch`, `Clear filters`, and a manual Refresh button) and `.ud-row` table rows with consistent `28px` outer horizontal padding on the first and last columns.
- Added an **Active Exam** spotlight card for open/in-progress sessions, live relative countdowns (`Starts in ...` / `Closes in ...`), CEFR level pills, distinct **Session** and **Your attempt** status pills, non-misleading action states (`Start exam` / `Resume` / `Completed` / `Not open yet` / `Cancelled`), and Retry / empty-state reset actions.
- Verified with `npm.cmd --prefix frontend test` (`108/108` passed) and `npm.cmd --prefix frontend run build`.

## Schedule Exam Validation & 5-Minute Lead-Time Constraint — 2026-12-29

- Fixed `moduleDurations` validation in `backend/src/features/sessions/validators/sessions.schema.js` (`createSessionSchema`, `updateSessionSchema`) by replacing `z.record(z.enum(...), ...)` (which in Zod v4 required all 4 module keys) with a shared `z.partialRecord(...)` schema so papers with a subset of modules validate cleanly.
- Reduced the minimum schedule lead-time constraint from 15 minutes to 5 minutes (`5 * 60 * 1000`) in `backend/src/features/sessions/services/sessions.service.js` and `frontend/src/pages/sessions/components/ScheduleExamModal.jsx`, and scoped the HTML `min` attribute on the `datetime-local` input so editing other fields on an existing session does not trigger native past-date blocking.
- Added partial/invalid `moduleDurations` unit tests in `backend/src/features/sessions/tests/sessions.schema.test.js`.

## Page and backend feature ownership — 2026-12-29

- Consolidated frontend features under pages, moved shared configuration to src/config.js and routed page requests through domain API modules. Fixed missing library state and announcement handler references.
- Split admin subrouters under the existing access checks, colocated validators and tests, and moved database commands under the backend. Both 019 migrations retain their full filenames.
- Copied 107 indexed packages to the ignored German-tests seed source and verified 2,306 files by SHA-256. Runtime uploads remain in backend/data/tests. Removed 31 empty directories.
- On disposable PostgreSQL 18, all 20 migrations passed concurrency, repeat, rollback and retry checks. All 70 backend and 108 frontend tests passed. Lint passed with 87 warnings. The production build passed with workspace-local TEMP and TMP.
- Chrome smoke checks rendered login and all three portals with mock API responses. Full browser workflows remain unverified. Compose mounts and Dockerfile copy sources passed static inspection. Docker was unavailable.
- Offline validation reported issues in 30 packages. The database seed dry run accepted 77 of 107 packages and wrote no records. Review unsupported question blocks, empty answer keys and missing category mappings before importing.

## Database-Driven Filters & Explicit Unassigned States - 2026-12-28

- Removed hardcoded `'Nadiad'` branch fallbacks in `ExamSessionsPage.jsx`, `sessions.service.js`, `BatchDetailsPage.jsx`, and `BatchFormModal.jsx`, displaying explicit `'Unassigned'` when `branch_name` is missing.
- Replaced title-guessed categories (`Worksheets`, `Unit Tests`, etc.) in `TestSelectionPage.jsx` with database `category_id` / `category_name` filtering and `'Uncategorized'` fallback.
- Replaced hardcoded `['A1', 'A2', 'B1']` filter lists in `LibraryPage.jsx`, `CategoriesPage.jsx`, and `PracticePage.jsx` with options derived from authorized API responses (`/admin/courses/levels`, `/library/categories`, `allowedLevels`).

## German-Language Search Normalization (SQL & Frontend) - 2026-12-28

- Added `backend/db/migrations/019_german_search_normalization.sql` (`normalize_german_search(text)`) and `backend/src/core/utils/searchNormalize.js` (`normalizeGermanSearch`, `matchesGermanSearch`, `matchesAnyGermanSearch`, `toSqlLikePattern`) handling NFC/NFD Unicode normalization, case-folding, repeated/trimmed whitespace, literal `LIKE` wildcard escaping, and German transliteration (`ß`→`ss`, `ä`→`ae`, `ö`→`oe`, `ü`→`ue`).
- Updated all SQL search repositories/controllers (`users.controller.js`, `batches.repository.js`, `teacher.repository.js`, `library.repository.js`, `categories.controller.js`, `sessions.repository.js`, `attempts.repository.js`) and in-memory service filters (`attempts.service.js`, `sessions.service.js`).
- Added `frontend/src/utils/searchNormalize.js` and updated all frontend local search sites (`resultDisplay.js`, `CategoriesPage.jsx`, `TeacherBatchesPage.jsx`, `PracticePage.jsx`, `TestSelectionPage.jsx`, `PracticeModulePages.jsx`, `StudentSessions.jsx`, `BatchMembersTab.jsx`, `BulkAssignModal.jsx`, `PerformanceBrowse.jsx`).
- Exam answer evaluation (`scoring/services/answerText.js`, `utils/answerText.js`) remains untouched.

## Server-Side Search & Standardized Pagination Across Directories - 2026-12-28

- Added `backend/src/core/utils/pagination.js` (`parseListParams`, `buildPaginatedResponse`) supporting `?search=&page=&limit=` (with `q`/`pageSize` compatibility), `{ data, pagination: { page, limit, total, totalPages } }` envelopes, resource-specific compatibility keys, deterministic SQL tie-breakers, and out-of-range page clamping.
- Added/updated server-side filtering, counting, and pagination across `admin/users` (`users.controller.js`), `admin/batches` (`batches.repository.js`), `teacher/students` (`teacher.repository.js`, `teacher.controller.js`, `teacher.schema.js`), `library` (`library.repository.js`, `library.service.js`), `admin/categories` (`categories.controller.js`), `sessions/batches`, `sessions/batches/:batchId`, `sessions/:sessionId/participants` (`sessions.service.js`, `sessions.schema.js`), `attempts/review/queue`, and `attempts/history` (`attempts.service.js`, `attempts.schema.js`).
- Wired frontend server-backed directory hooks and UI controls (`useUsersList.js`, `useLibraryList.js`, `TeacherStudentsPage.jsx`, `CategoriesPage.jsx`, `WritingReviewPage.jsx`, `ExamResultsPage.jsx`, `PerformanceBrowse.jsx`) with `500 ms` debounced search, `AbortController` cancellation, page-1 reset on filter/search change, cross-page selection preservation, and `Clear all filters`.

## Search Debouncing, Cancellation & Local Filtering Standardization - 2026-12-28

- Standardized `frontend/src/hooks/useDebounce.js` (`DEFAULT_SEARCH_DEBOUNCE_MS = 500` and `useDebouncedSearch` hook) and added `isAbortError()` in `frontend/src/shared/api/errorHandler.js` to recognize both `ApiError(isAborted)` from `client.js` and `AbortError`.
- Added `frontend/src/pages/batches/hooks/useBatchesList.js` and refactored `BatchesPage.jsx` to use `500 ms` debounced search, `AbortController` request cancellation, stale-response guards, and page-1 reset on committed search change.
- Updated `ExamSessionsPage.jsx` and `SessionBatches.jsx` to use `useDebouncedSearch` (`500 ms`), `AbortController` cancellation for both batch and session searches, and page-1 reset on committed search change.
- Updated `UsersPage.jsx` (`500 ms` debounce on user search, plus server-backed `500 ms` debounced + `AbortController` batch picker lookup fixing the 10-batch `limit` truncation).
- Removed unnecessary `200 ms` / `250 ms` debounces on already-loaded local datasets in `CategoriesPage.jsx` and `LibraryPage.jsx` so all local-dataset search bars filter immediately.
- Added `frontend/src/hooks/useDebounce.test.js` (`npm --prefix frontend test`: 107/107 passed) and verified `npm --prefix frontend run build`.

## Unified Frontend HTTP Client & Feature APIs - 2026-12-28

- Consolidated frontend HTTP communication into `frontend/src/shared/api/client.js` (`request`, `mutate`, `upload`, `apiFetch`, `notifyExpiredSession`, `getAuthToken`, `setAuthToken`), `frontend/src/shared/api/errorHandler.js`, and `frontend/src/shared/api/queryCache.js`, removing duplicate `api.js`, `apiClient.js` (Axios wrapper), and `requestBuffer.js`.
- Organized feature-scoped API modules under `frontend/src/pages/` matching `BFF-IELTS-CBT-1` (`users/api/usersApi.js`, `batches/api/batchesApi.js`, `library/api/libraryApi.js`, `sessions/api/sessionsApi.js`, `exam/api/attemptsApi.js`), and updated `analysisApi.js`, `authApi.js`, `examResultsApi.js`, `historyApi.js`, and all UI callers.
- Added unit tests in `frontend/src/shared/api/client.test.js` covering auth headers, timeouts, cancellation, `401` session expiration, and error normalization.

## Validation Middleware Alignment (`attempts` & `sessions`) - 2026-12-28

- Replaced all 20 positional `validate(schema, 'body'|'params'|'query')` calls in `backend/src/features/attempts/routes/attempts.routes.js` and `backend/src/features/sessions/routes/sessions.routes.js` with `validate({ body, params, query })`.
- Added a fail-fast guard in `backend/src/core/middleware/validate.js` so calling `validate()` without `{ body, params, query }` throws at route registration time instead of silently passing invalid requests.
- Added negative HTTP validation tests in `backend/tests/integration/regression.test.js` verifying `400 Validation failed` before any DB write across attempts and sessions endpoints.

## PostgreSQL Pool, Readiness & Graceful Shutdown - 2026-12-28

- Updated `backend/src/core/config/env.js` and `backend/src/core/config/db.js` to configure `max: 20` (`DB_POOL_MAX`), `idleTimeoutMillis: 30000` (`DB_IDLE_TIMEOUT_MS`), `connectionTimeoutMillis: 5000` (`DB_CONNECTION_TIMEOUT_MS`), `statement_timeout: 15000` (`DB_STATEMENT_TIMEOUT`), and `idle_in_transaction_session_timeout: 30000` (`DB_IDLE_TX_TIMEOUT`), plus `pool.on('connect')` checked-out client error listeners and structured `logger` output.
- Updated `backend/src/app.js` (`lifecycle.isShuttingDown`, `503` readiness status on shutdown or DB unavailability) and `backend/src/server.js` (fail-fast exit on startup DB failure without listening, plus `SIGTERM`/`SIGINT`/`uncaughtException` graceful HTTP & pool drain).
- Added pool configuration and `503` readiness tests in `backend/tests/integration/regression.test.js`. Pre-production load testing of connection capacity remains to be run against a target PostgreSQL instance.

## Test, ESLint & Baseline Parity with IELTS CBT - 2026-12-28

- Aligned root ESLint setup with `BFF-IELTS-CBT-1` (`eslint.config.mjs`, root `package.json` `devDependencies` for `eslint`, `@eslint/js`, `eslint-plugin-react`, `eslint-plugin-react-hooks`, `globals`, `prettier`, and root `lint` / `format:check` / `test` scripts).
- Updated `frontend/package.json` `"test"` to run all 93 existing frontend tests (`scripts/*.test.mjs` + `src/components/companion/*.test.js`) alongside new `src/pages/exam/tests/*.test.js` regression tests.
- Updated `backend/package.json` `"test"` to run `tests/*.test.js` and `tests/integration/*.test.js`.
- Recorded pre-restructuring baseline in `docs/SECURITY_TESTING.md` and added regression tests in `backend/tests/integration/regression.test.js` and `frontend/src/pages/exam/tests/`.

## Search Normalization: Ignore Hyphens & Spaces - 2026-12-29

- Updated `normalizeGermanSearch` in `backend/src/core/utils/searchNormalize.js` and `frontend/src/utils/searchNormalize.js` plus PostgreSQL `normalize_german_search` via `backend/db/migrations/021_search_ignore_hyphens_and_spaces.sql` to strip spaces and hyphens (`-`) during search.

## Test Library: Edit Test (Metadata + Timings) & Duplicate Version Fix - 2026-12-29

- Updated `backend/src/features/library/services/seedService.js` to use `pkg.folderName` as the default paper name and skip creating `-v2`/`-v3` duplicates when `package_hash` matches an existing `published` or `archived` paper.
- Replaced `dedupePapersAndSyncNames.js` with `backend/scripts/db/syncLibraryFromIndex.js` and ran it against `backend/data/tests/index.json`: synced all `107` canonical entries (`paperId`, `name`, `level`, `category_id`) and removed `33` `-v2`/`-v3` duplicate rows.
- Updated `PATCH /api/library/:id` and `PATCH /api/library/:id/durations` in `backend/src/features/library/controllers/library.controller.js` so Admin/Teacher can edit metadata (`name`, `level`, `category_id`, synced to `config.json`) and timings on any paper (draft or published).
- Renamed **Edit timings** to **Edit test** in `frontend/src/pages/library/components/PapersTable.jsx` and upgraded the modal in `frontend/src/pages/library/LibraryPage.jsx` to edit both paper metadata and module timings. Verification left to user.

## Test Library & Users Selection Highlight + Sticky Bulk Bar - 2026-12-28

- Fixed partial-cell selection highlighting in `frontend/src/pages/library/components/PapersTable.jsx` and `frontend/src/pages/library/LibraryPage.css` by using `is-selected` (matching `UsersTable.jsx` and `directory.css`), wrapping `<div className="ud-cell-user">` inside `<td>`, and keeping `.ud-row.is-selected:hover td` uniform in `frontend/src/shared/styles/directory.css`.
- Made `.ud-bulk-bar` (Users) and `.library-page .portal-bulk-bar` (Test Library) sticky at `top: 0` inside `.portal-main` (`z-index: 15`) with opaque tinted backgrounds for light and dark themes. Verification left to user.

## Exam Sessions: Edit Exam & Delete Permanently - 2026-12-28

- Added `PATCH /api/sessions/:sessionId` and `DELETE /api/sessions/:sessionId` in `backend/src/features/sessions/` (`sessions.schema.js`, `sessions.routes.js`, `sessions.controller.js`, `sessions.service.js`, `sessions.repository.js`) to support editing exam paper/title/timings/module durations and permanently deleting an exam session and its attempts inside a transaction.
- Reused `ScheduleExamModal.jsx` (via `initialSession` edit mode) and `Modal.jsx` (permanent delete confirmation warning) from `BatchSessions.jsx` and `ExamSessionsPage.jsx`, adding **Edit exam** and **Delete permanently** to the 3-dot `RowMenu`. Verification left to user.

## Edit Batch Active/Inactive Toggle & Student Deactivation - 2026-12-28

- Added an `isActive` (`Batch is active`) checkbox to the Edit Batch modal in `frontend/src/features/batches/components/BatchFormModal.jsx`, with a confirmation warning pop-up when deactivating a batch that still has enrolled students (prompting to move students to another batch first or proceed to mark both the batch and its students inactive).
- Updated `updateExistingBatch` in `backend/src/features/batches/services/batches.service.js` to automatically mark enrolled students (`member_role = 'student'`, `role = 'student'`) as `status = 'rejected'` (inactive) within the same transaction when a batch transitions from active to inactive. Verification left to user.

## Create User Modal UI Redesign - 2026-12-28

- Redesigned the Create User modal in `frontend/src/pages/users/UsersPage.jsx` with scoped `.cu-modal*` styles in `frontend/src/shared/styles/directory.css` to match the IELTS modal layout (clean `Create user` + `Close` header, live summary card with avatar/role/approved pills, borderless uppercase sections, red required field labels, rounded inputs, and `Cancel` / `Create user` footer), preserving all existing fields and autofill protections. Verification left to user.

## Create User Modal Autofill Fix - 2026-12-28

- Added `autoComplete="off"` to the Create New User `<form>` and identity/contact inputs, `autoComplete="new-password"` to the password input, and distinct `create-user-*` `name` attributes in `frontend/src/pages/users/UsersPage.jsx` so browsers do not autofill the logged-in admin's saved email/credentials. Verification left to user.

## DirectoryTabs Sticky Bar Removal - 2026-12-28

- Removed `sticky` prop from `DirectoryTabs` in `frontend/src/pages/users/UsersPage.jsx` and `frontend/src/components/DirectoryUI.jsx`, and removed `.ud-tabs.is-sticky` from `frontend/src/shared/styles/directory.css` so directory tabs no longer stick on Admin or Teacher views. Verification left to user.

## Module 5 · Server grading and paper delivery · 28 December 2026

The API freezes the grading data at admission, scores objective submissions and revisions, and confirms completion in paper order. Students receive filtered paper data. Writing stays manual. Migration 018 was verified on disposable PostgreSQL only. Deploy the migration and both services together.

Backend 54/54, frontend 93/93, production build and 18 migrations passed. The local content check admitted 87 complete papers. Seventeen worksheets still need reviewed keys. Server deadlines and autosave remain open.

## Notifications UI & Inbox Parity (Admin, Teacher, Student) - 2026-12-28

- **Database (`017_notification_enhancements.sql`):** Added `severity`, `category`, and `requires_confirmation` to `notifications`, plus nullable `read_at`, `dismissed_at`, and `confirmed_at` on `notification_reads`.
- **Backend (`backend/src/features/notifications/`):** Updated `GET /api/notifications` to return inbox `notifications` + `unreadCount` for all roles (including Admin) and `sent` for Admin/Teacher; enabled `teacher` + `admin` announcement creation (`POST /api/notifications`) and owner/admin deletion (`DELETE /api/notifications/:id`); added `POST /api/notifications/:id/dismiss`, `POST /api/notifications/dismiss-all`, and `POST /api/notifications/:id/confirm`.
- **Frontend (`NotificationsPage.jsx`, `NotificationCenter.css`, `PortalNavbarActions.jsx`):** Rebuilt Notifications page across Student, Teacher, and Admin portals to match IELTS CBT layout (`Notifications` header card with `Mark all as read`, `Clear all`, and role-gated `New announcement`; `Inbox` panel with `All`, `Unread`, `Important`, `Needs confirmation`, and `Sent` tabs; relative timestamps, severity/category/confirmation chips, unread left accent bar + dot, per-card `Clear`/`Confirm`/`Delete` actions, and theme-token dark mode support).
- **Verification:** `npm.cmd --prefix backend test` passed (`50/50`, 1 pre-existing skip) and `npm.cmd --prefix frontend run build` passed. Live database migration (`017_notification_enhancements.sql`) and live multi-role browser checks remain to be run against the target PostgreSQL instance.

## Module 4 implemented with content review pending - 2026-12-28

Shared paper validation and review mapping now cover the indexed German formats.
Frontend 93/93, backend 47/47 including PostgreSQL and production frontend build passed.
Catalog validation passes 87 of 104 packages. The 17 remaining worksheets require
teacher decisions for 113 blank keys. Existing publications were not modified in the
database. Both private local paper trees were updated. See EXAM_SYSTEM and SECURITY_TESTING.

## Module 3 implemented - 2026-12-28

Scheduled admission and module save receipts are implemented. See [exam behavior](EXAM_SYSTEM.md),
[API contracts](API_CONTRACTS.md) and [verification](SECURITY_TESTING.md). No application database
migration, IELTS changes or paper edits. Server scoring, authoritative finality, draft recovery
after reload and the paired browser baseline remain open. The eight existing grading failures
remain for paper review.

## Module 2 implemented - 2026-12-27

Repaired migration/test-seed imports, serialized migrations on one client, restored
six original frontend scripts from c85be38^, added explicit non-overwriting admin
setup and a disposable PostgreSQL verifier. Dependency resolution now uses the
root workspace lock only; removed obsolete nested locks. Demo seed dependency
lookup supports hoisting, but its destructive behavior is unchanged and it was
not executed. Clean isolated npm ci (lifecycle scripts disabled) and backend
tests 42/42 pass. PostgreSQL 18 verified 16 migrations, concurrency, repeat run,
retained data, rollback/retry and administrator setup. Frontend build passes with
workspace-local TEMP/TMP. Flow 5/5, grading 5/13, presentation 13/13, validation
1,529 diagnostics. Grading/content failures remain open. No application DB,
private package or IELTS edits. Await approval for Module 3.

## Module 1 completed ? 2026-12-27

User approved account approval and route permissions. Added requireApproved to admin, teacher, student, library and notifications route groups, preserving existing sessions/attempts guards and auth account access. Updated approved-user HTTP fixtures and added real HTTP tests with mocked account state for all roles, both prefixes and seven route groups, including approval changes with an unchanged token. npm.cmd --prefix German_Test_Center/backend test passes 42/42. Live database/browser acceptance remains open. No database or IELTS edits. Await approval before Module 2.


Last updated: 2026-12-27

- **Test Library preview modal `0 items` hidden:** Updated the Preview Module Picker Modal in `frontend/src/pages/library/LibraryPage.jsx` so the item-count subtitle only renders when `isLoadingThis` is true or `modInfo.count > 0`, hiding `0 items` while preserving `Loading...` and non-zero counts. Frontend production build (`31.18s`) passes.

- **Categories page UI alignment:** Rebuilt `frontend/src/pages/admin/CategoriesPage.jsx` using the shared `DirectoryUI` (`.ud` card, `DirectoryTabs` per CEFR level, `DirectorySearch`, `.ud-table` with portaled `RowMenu`, `Pagination`, and `Modal` dialogs for Add/Rename/Delete/Assign tests) and added `@media (max-width: 640px)` responsive rules in `frontend/src/shared/styles/directory.css`.
- **Batch service `payload is not defined` fix:** Removed 6 stray `payload.schedule` blocks from `createNewBatch`, `addBatchSchedule`, `removeBatchSchedule`, `assignMemberInClient`, `updateMemberCourses`, and `removeBatchMemberById` in `backend/src/features/batches/services/batches.service.js` (keeping only the legitimate block in `updateExistingBatch`). Backend tests (`40/40`) pass.
- **Results detail & reusable components (Admin, Teacher, Student):** Refactored `frontend/src/pages/results/components/ResultDetail.jsx` to match the IELTS `ResultDetail` architecture and UI using reusable components (`frontend/src/pages/results/constants.js`, `ScoreBadges.jsx`, `ResultOverview.jsx` with `recharts` module bar chart, correct/incorrect donut, and weakest sections, `MarkingPanel.jsx` for Writing/Speaking evaluation, `QuestionReview.jsx`, and `utils/resultReports.js` for `Download / Print PDF`, `Text report`, and per-module JSON export). Preserved German raw/percentage scoring (`X/Y` and `%`), `Grammar` module, question-level writing marks, `Review paper`, and existing APIs. Updated `ExamResultsPage.jsx` to pass the session/paper title as `backLabel`. Production build (`50.82s`) and `examFlow.test.mjs` (`5/5`) pass; `grading.test.mjs` remains at the `5/13` content-drift baseline; live multi-role browser checks remain open.
- **Exam Sessions batches pagination:** Added client-side pagination (default `25` rows per page, editable `25 / 50 / 100` via `Pagination` from `DirectoryUI.jsx`) to `frontend/src/pages/sessions/components/SessionBatches.jsx`, resetting to page 1 on search changes.
- **Admin Users UI polish:** Updated the `Export CSV` button in `frontend/src/pages/users/UsersPage.jsx` to match the IELTS `Export to Excel` soft-filled button style (`.ud-secondary-btn` in `directory.css` with `FileSpreadsheet` icon, preserving CSV export) and made the `All / Pending / Students / Teachers / Admins` `DirectoryTabs` bar sticky below the 62px topbar (`.ud-tabs.is-sticky` via `sticky` prop on `DirectoryTabs` in `DirectoryUI.jsx`).

- **Test library implementation:** approved frontend scope is implemented for Admin/Teacher. Shared directory/table/search/tabs, fixed 25-test pagination, page-scoped bulk selection with retained outside-page IDs/counts, reference-style portaled menus and expanded details use existing APIs. Validation requires explicit evidence for Passed. Positive stored audio length is shown; missing/legacy-zero audio and unsupported usage/uploader facts show Unavailable. Library dialogs and quick selection escape scroll clipping and overlay mobile navigation. Build passes; presentation tests 4/4 and exam-flow 5/5 pass. Final synthetic browser checks 152/152 pass across 16 role/theme/width screens, boundary datasets, menus/details, exact bulk IDs, retries, archive clamping and one-content-scroller checks. Menus measure 196px wide/12px corners. Live writes and exhaustive authoring/preview regressions remain unverified. See Module 02 for artifacts and affected paths. No backend/database/IELTS edits.

- **Test library planning review:** compared IELTS/German directory, list/details payloads, shared menu/pagination components and scroll styles. German currently renders the full filtered list without pagination, uses an inline action dropdown, and ignores durations/corrections in its minimal details dialog. Module 02 proposes fixed 25-test pages, reference directory/menu/scroll presentation and complete available metadata while preserving German operations. Missing validation must no longer imply Passed. Unsupported audio/usage/uploader aggregates need separate backend approval. Planning/documentation only; no library application edits or runtime checks in this review.

- **Profile follow-up:** removed the German-specific details disclosure for Student, Teacher and Admin at the user's request, including unused helper/data derivation and disclosure/table CSS. Existing enrollment/teaching sections, edit pencil, full edit payloads, password flow and settings remain. Earlier screenshot/check counts predate this removal.

- **Profile page implementation, all roles:** user approved the IELTS hierarchy with expandable German-only details and the existing current-password flow. Replaced the Profile hero/tabs with reference identity/personal/role sections, settings and logout. Added scoped reference CSS, responsive spacing, German statuses/multi-batch data, styled edit/password dialogs, load/retry feedback and submit guards. Existing APIs, validation, email permissions and editable fields are preserved. Logout is passed through the shared shell and three portals. Populated synthetic reference/German comparisons and interaction checks are recorded in Module 02. No IELTS/backend/database changes in this task.

- **Profile focused verification:** build passes, exam-flow tests 5/5. All 102 German browser checks pass; 24 German and 24 IELTS populated captures cover three roles, two themes and four widths. Nine measured geometry/typography/color properties match in every pair. Save failure/recovery, password mismatch/success, role email permissions, empty/multi-batch views, keyboard focus, switches and logout pass against mocked APIs. Live writes and full zoom/long-data coverage remain unverified. Screenshot evidence is in workspace `.build-tmp/profile-german/` and `.build-tmp/profile-reference/`.

- **Profile page review, planning only:** compared current IELTS/German Profile markup, styles, dialogs and role/profile API fields. Existing German Profile does not match the reference hierarchy. Module 02 records the proposed three-role layout, contract exceptions and open choices for German-only details and password flow. No application changes or new runtime verification in this review.

- **Final synthetic verification for the UI pass:** production build passes; 232 portal captures across 29 destinations, two themes and four widths render without blank screens, JS exceptions or document overflow. The hidden-label overflow is fixed. Synthetic reading selection/flags/reset/theme persistence pass; writing/form/structured-writing and listening overlay render; dark-mode writing PDF uses a white surface. Shared reference theme toggle/transition is used in portals and exam headers. Full populated/live visual acceptance remains open in Module 02.

- **2026-12-26 UI implementation in progress.** Approved P0–P5 now includes shared shell/theme updates, Drizzle with German adapters and Profile switch, matching login hero, role-aware Notifications, accessible shared dialogs, exam annotations/flags/reset confirmations, and token-based exam/report/question styling. Production build passes with workspace-local TEMP/TMP. Exam-flow 5/5 and companion 55/55 pass. Grading remains at the documented 5/13 baseline. Initial synthetic browser run covered 116 role/page/theme/width combinations without JS exceptions and found phone directory overflow, under correction/recheck. See [Module 02](../../02_design_system.md) for open acceptance checks. No full-parity claim or new backend/database implementation.

- **2026-12-25 (Whole-website UI audit and plan; documentation only):** Compared current IELTS/German role navigation, page composition, shared controls, theme imports and affected data contracts. [Module 02](../../02_design_system.md) maps all current destinations, dialogs, exams, question renderers, revisions and fallback screens to proposed improvements. User confirmed both IELTS light/dark themes, current German behavior/filters, preserved frontend structure/format, and a dedicated Notifications page in the proposed scope. The page proposal uses existing APIs and explicitly limits history to the latest 50 returned items. No application code changed; no new browser captures or runtime tests. Concrete implementation scope awaits approval; Module 01 remains partially verified.

- **2026-12-25 (Request management implementation)** Approved shared TanStack Query caching in Fetch and Axios clients. Ordinary page polling removed, visible notification polling uses 60 seconds, assigned exams retain 20 seconds. Session token changes clear query state. Writes invalidate related query groups and manual refresh invalidates queries. Authentication and attempt reads bypass caching. OTP verification checks loading and resend starts cooldown before sending. Exam flow 5/5 passed. Live multi-role browser checks remain pending.

- **2026-12-25 (Portal request audit)** Found independent page and notification polling across roles. Mocked Fetch confirmed concurrent deduplication and repeated sequential GETs. Query adoption and polling changes remain open pending approval. No application behavior changed.

- **2026-12-25 (API caching):** Applied `no-store` to protected and dynamic API JSON under both prefixes. Fetch and Axios bypass the five-second response buffer for these routes and invalidate cached reads around writes. Authenticated library assets retain private conditional revalidation. Headless Edge showed the notification badge update on the first focus refresh after a change in temporary PostgreSQL tables.
- **Caching verification:** Backend 40/40 and frontend exam flow 5/5 passed. The production build passed with a workspace-local temp directory. The grading suite passed 5/13. Browser checks for user management, results, attempt history and sessions remain open.

## UI Alignment Step 5 — Admin Exam Sessions (IELTS Screenshot Match) (2026-12-25)

- Extracted `pages/sessions/components/SessionBatches.jsx` matching IELTS `SessionBatches.jsx` and the uploaded screenshot (`Exam sessions` header + Asia/Kolkata subtitle, `Search batches`, 5-column table: `Batch`, `Students`, `Exams`, `Next exam`, indigo `Open >` button).
- Replaced ~490 lines of Screen 1 KPI/filter/card clutter in `ExamSessionsPage.jsx` with `<SessionBatches />`, preserving Screen 2 (batch sessions + `ScheduleExamModal`) and Screen 3 (participants, warnings, elapsed time, printable result).
- **2026-12-25 (Batch Sessions Screen 2):** Extracted `pages/sessions/components/BatchSessions.jsx` matching the uploaded IELTS screenshot (`< All batches`, `<Batch Name>` + subtitle, `Schedule exam`, `All / Upcoming / Open now / Ended / Cancelled` underline tabs, `Search exam papers`, 6-column table with `⋮` menu: `Attendance & results`, `Cancel exam`). Preserved `ScheduleExamModal` and Screen 3.
- **2026-12-25 (DirectoryUI Consolidation):** Replaced `components/common/RowMenu.jsx` with `components/DirectoryUI.jsx` (`countText`, `DirectorySearch` with clear `X` button, `DirectoryTabs`, and portal-based `RowMenu`), matching `BFF-IELTS-CBT-1/frontend/src/components/DirectoryUI.jsx`. Wired `UsersTable.jsx`, `SessionBatches.jsx`, `BatchSessions.jsx`, `BatchesPage.jsx`, `TeacherBatchesPage.jsx`, and `UsersPage.jsx` to `DirectoryUI.jsx`, deleted `components/common/RowMenu.jsx`, and verified `Select-String` found zero stale `common/RowMenu` imports. Frontend production build **passed** (`52.18s`, main bundle `1,040.55 kB`).
- **2026-12-25 (Session Participants Modal & Attempts Roster):** Updated [BatchSessions.jsx](frontend/src/pages/sessions/components/BatchSessions.jsx) 3-dot `RowMenu` to `Participants`, `Attempts`, and `Cancel exam` (preserving existing German API mappings). Added the IELTS-style `Participants` modal (`Participants · <title>` with `Eligible` list) and extracted [SessionRoster.jsx](frontend/src/pages/sessions/components/SessionRoster.jsx) + [session-roster.css](frontend/src/pages/sessions/components/session-roster.css) (4 KPI tiles `Assigned` / `Started` / `Submitted` / `Not started`, `Students in this session` list with `Results` button opening `AttemptResultPage`). Frontend production build **passed** (`35.08s`, main bundle `1,041.70 kB`).

## UI Alignment Step 4 — Admin Users (IELTS Screenshot Match) (2026-12-25)

- Extracted `pages/users/constants.js` and `pages/users/components/UsersTable.jsx` matching `BFF-IELTS-CBT-1/frontend/src/pages/users/`.
- Renamed heading from `Users & Approvals` → **`Users`**, aligned to `directory.css` (`.ud` card, live count subtitle, `Export CSV` / `Bulk Upload` / `Create user`, underline tabs `All / Pending / Students / Teachers / Admins` with pill counts, single filter row `Search name or email` · `Batch` · `Status`).
- Preserved multi-select bulk actions (floating bar appears only when rows are checked), `BulkUploadUsersModal`, `Approve`, `Create User`, `Manage User`, and `View students` batch filter sync from Batches.
- **2026-12-25 (Theme Unification & Copy Cleanup):** Replaced **49** hardcoded old blue values (`#234c91`, `#1d4180`, `#14243b`, `#2563eb`, `#1d4ed8`, `#3b82f6`, `#60a5fa`, `#eff6ff`, `#eaf2ff`, `#bfdbfe`) with IELTS theme tokens (`var(--color-accent)`, `var(--color-accent-hover)`, `var(--color-accent-soft)`) across `portal.css`, `dashboard.css`, `reports.css`, `BulkUploadUsersModal.jsx`, `BatchOverviewTab.jsx`, `BatchScheduleTab.jsx`, and `ProfilePage.jsx`. Shortened `UsersPage.jsx` green bulk-assign/approve/course/deactivate notices to crisp one-liners (e.g. `Assigned batches to 3 users`).
- **2026-12-25 (Live Presence `Online now`):** Reverted previous row underline/cell-border CSS. Added lightweight in-memory `backend/src/features/notifications/services/presence.js` (60s window matching 20s polling), touched in `authMiddleware.js`, returned as `is_online` from `GET /api/admin/users`. Added IELTS green avatar corner dot (`.ud-avatar.is-online::after`), `Online now` label under email (`UsersTable.jsx`), and `· N online now` subtitle count (`UsersPage.jsx`). Backend **38/38 passed**; frontend build **passed** (`40.89s`).
- **2026-12-25 (Users 25-Row Pagination):** Added `PAGE_SIZES` (`[25, 50, 100]`), `pageNumbers()`, and `Pagination` to [DirectoryUI.jsx](frontend/src/components/DirectoryUI.jsx) + `.ud-pager*` styles in [directory.css](frontend/src/shared/styles/directory.css), matching IELTS. Wired client-side `25`-row default pagination into [UsersPage.jsx](frontend/src/pages/admin/UsersPage.jsx) (`Showing X–Y of N`, `Rows` selector, `< 1 2 … >` page buttons, page reset on filter/tab/search/sort changes). Frontend production build **passed** (`27.55s`, main bundle `1,044.39 kB`).

## UI Alignment Step 3 — Admin Batches (IELTS Screenshot Match) (2026-12-25)

- Added `frontend/src/shared/styles/directory.css` matching IELTS `directory-base.css` (`.ud` card, header, underline tabs with counts, clean search bar, 5-column table, status dot pill, floating `⋮` menu, light & dark mode).
- Rebuilt `pages/admin/BatchesPage.jsx` to match IELTS Batches cleanly (no KPI/filter clutter): `Batches` header + `Create batch` button, `All / Active / Inactive` tabs, `Search batches`, 5-column table (`Batch`, `Students`, `Teachers`, `Status`, `⋮` menu with `View students`, `Analytics`, `Edit batch`, `Teacher assignments` using `useOutsideMenuClose`).
- Wired `onNavigate={navigateTo}` in `AdminPortal.jsx`; all existing German mappings (`BatchFormModal`, `/admin/batches/:batchId` with 6 tabs, `batchesApi`) preserved unchanged.
- **2026-12-25 (Batch Flows):** Added `TeacherAssignmentsModal.jsx` (assign/remove teachers popup using `batchesApi.getBatch`, `listApprovedUsers('teacher')`, `assignMember({ memberRole: 'teacher' })`, `removeMember`). Wired Admin `View students` to `UsersPage` (`Students` tab) with `initialBatchId` filter & removable batch chip. Aligned `TeacherBatchesPage.jsx` to the exact IELTS `directory.css` UI and `⋮` menu (`View students`, `Analytics`).
- Frontend production build **passed** (`44.09s`).

## UI Alignment Step 2 — Directory Theme (Users, Teachers, Students, Admin) (2026-12-24)

- Updated `frontend/src/shared/styles/portal.css` to match IELTS `directory-base.css` across all Admin, Teacher, and Student screens: `18px` radius quiet `.portal-panel`, `22px` bold titles (`letter-spacing: -0.02em`), `10px` solid `#4338ca` primary button with `scale(0.98)` press, clean `2px` underline active tabs, and replaced all remaining hardcoded dark blue/slate overrides (`#1b2230`, `#0d1117`, `#3b82f6`, `#60a5fa`, `#21293a`) with IELTS tokens (`#09090b`, `#18181b`, `#303036`, `#a5b4fc`). Kept `--brand-red: #a8312d` for the BFF badge.
- Frontend production build **passed** (`36.28s`).

## UI Alignment Step 1 — Auth & 2FA Animation (2026-12-24)

- Added `pages/auth/components/OtpInput.{jsx,css}` (6-digit spring-bounce boxes, focus glow, filled tint, paste/arrow/backspace navigation, auto-submit on 6th digit for verification) and `BffSuccessAnimation.{jsx,css}` (blurred backdrop, SVG spinner → green ring → checkmark stroke, animated BFF mark, pulsing verified pill).
- Updated `shared/styles/auth.css` to match `BFF-IELTS-CBT-1` (`1.15:1` split, `3px` indigo partition glow, radial form bg, `500px` `20px`-radius card, pill tabs, step fade-in, focus rings, dark mode, responsive layout; `FestiveHero` excluded).
- Wired `OtpInput`, `BffSuccessAnimation` (plays ~1.35s on login / OTP verify before entering portal), and light/dark toggle in `AuthPage.jsx`. All German backend auth/approval flows preserved.
- **2026-12-24 (Refinement):** Restructured `pages/auth/` to match IELTS layout (`api/authApi.js`, `hooks/useAuthFlow.js`, `AuthPage.css`, `components/{LoginForm,SignupForm,VerifyOTPForm,ForgotPasswordForm,ResetPasswordForm,OtpInput,BffSuccessAnimation}`). Copied official `bff-logo.png` & `bright-future-foundation-login.png` into `public/assets/`, updated `index.html` favicon/title (`BFF German CBT`), fixed browser `-webkit-autofill` styling, added indigo overlay on `auth-hero.jpg`, and skipped `BffSuccessAnimation` for `student` logins (plays for staff only). New hero image generation hit a transient HTTP 503 capacity error on the image model (`auth-hero.jpg` kept unchanged).
- Frontend production build **passed** (`44.15s`).

## UI Alignment Step 0 — IELTS Design Tokens & AppShell (2026-12-24)

- Added `frontend/src/shared/styles/tokens.css` matching `BFF-IELTS-CBT-1` Light (`#F5F5F7`/`#FFFFFF`/`#4338CA` indigo) and Dark (`#09090B`/`#18181B`/`#A5B4FC`) tokens, radii, shadows, and transitions (seasonal themes & alien companion excluded). Imported first in `shared/styles/index.css`.
- Updated `shared/styles/portal.css` to map legacy German CSS vars onto IELTS tokens and match IELTS's 232px translucent sidebar, nav typography, hover tint, soft indigo active pill (`#EEF0FF`/`#4338CA` light, `#262747`/`#A5B4FC` dark), and dark surfaces.
- Frontend production build **passed** (`1m`).

## Navigation Labels & Student Portal Alignment (2026-12-24)

- **Student `My courses` removed:** Deleted `StudentCoursesPage.jsx`, removed `courses` from `studentNavigation.js` and `StudentPortal.jsx`; `Practice` remains the default Student landing page. Kept backend `GET /api/student/courses` to preserve the smoke test.
- **IELTS-aligned sidebar labels & groups:**
  - Student: `PRACTICE` (`Practice`, `Practice history`), `EXAMS` (`Exam sessions`), `PERFORMANCE` (`Results`, `Analysis`), `ACCOUNT` (`Profile`).
  - Teacher: `PEOPLE` (`Students`, `Batches`), `EXAMS` (`Exam sessions`, `Test library`, `Writing review`), `PERFORMANCE` (`Results`, `Analysis`), `PRACTICE` (`Practice history`), `ACCOUNT` (`Profile`).
  - Admin: `PRACTICE` (`Practice history`), `ACCOUNT` (`Profile`); kept `Categories`.
- **Page headers aligned:** `Practice`, `Exam sessions`, `Results`, and `Back to Exam sessions`.
- **Verification:** Frontend exam flow **5/5 passed**; frontend production build **passed** (`48.64s`, main bundle `1,047.81 kB`).

## Portal Cleanup — Dashboards & Question Bank Removed (2026-12-24)

- **Teacher & Student Dashboards removed:** Deleted `TeacherDashboardPage.jsx`, `StudentDashboardPage.jsx`, `fetchDashboardStats()`, `GET /api/attempts/dashboard-stats`, and unused `findModuleAverages()` / `findTeacherLiveExamCount()`.
- **Teacher Question bank placeholder removed:** Dropped `{ id: 'questions', label: 'Question bank' }` from `teacherNavigation.js` (`M01-11` closed).
- **Default landings (IELTS-aligned):** Teacher lands on `students`; Student lands on (and returns from results to) `practice` (`teacherNavigation.js`, `studentNavigation.js`, `useExamFlow.js`).
- **Verification:** Backend tests **38/38 passed**; frontend exam flow **5/5 passed**; frontend production build **passed** (`58.89s`, main bundle `-26.7 kB`).

## Folder Structure Alignment (IELTS-Style) (2026-12-24)

- **Backend (`backend/src/`):** Moved 52 files into `core/{config,errors,integrations,middleware,utils}/` and `features/<name>/{routes,controllers,services,repositories,schemas}/` with `index.js` barrels (`admin`, `attempts`, `auth`, `batches`, `categories`, `library`, `notifications`, `sessions`, `student`, `teacher`, `users`). Updated `app.js`, `packageUtils.js` (`TESTS_ROOT` depth), and `backend/tests/*.test.js`. Zero API URL or DB changes.
- **Frontend (`frontend/src/`):** Moved 19 files into `shared/api/` (`api.js`, `apiClient.js`, `requestBuffer.js`, `*.api.js`) and `shared/styles/` (`*.css`), rewriting imports across 35 files. Preserved `app/`, `components/`, `hooks/`, `utils/`, `pages/`, `features/`, `layouts/`, `schemas/`, `stores/`.
- **Verification:** Backend tests **38/38 passed**; frontend exam flow **5/5 passed**; frontend production build **passed** (`47.26s`).

## Architecture Fix Plan — Phases 0 & 1 (2026-12-24)

- **Phase 0 (Hygiene & Test Fixtures):**
  - Narrowed `.gitignore` from `tests/`, `data/`, `docs/` to `frontend/tests/` and `backend/data/` so `backend/tests/` and `docs/` can be tracked while keeping private paper content ignored (`M01-03`).
  - Declared `express-rate-limit` and `zod` directly in `backend/package.json` matching the root workspace versions.
  - Updated `frontend/scripts/grading.test.mjs` to point at `A1-unit 1` (preserving storage keys via `config.id`). All `ENOENT` failures are resolved; **8/13** grading tests now expose real `A1-unit 1` content/key drift (`config.json id "Unit 1" must be "A1-unit 1"`, `Matteo...?` ellipsis vs dots, prompt wording, and answer-key assertion) for content-owner review (`M01-02`).
- **Phase 1 (Exam Save Reliability — `M01-04`):**
  - Updated `useExamSubmission.js`, `useExamFlow.js`, and `ExamWorkspace.jsx` to block advancing to `transition` or `result` when `submitAttemptModule` fails for DB-backed attempts, guard against duplicate clicks (`isSubmitting`), persist local `moduleStatuses` only after server acknowledgment, and show a retry/dismiss alert banner preserving student answers.
  - Updated `frontend/scripts/examFlow.test.mjs` to verify failed save blocks progression and retry advances once acknowledged (**5/5 passed**).
- **Verification:** Backend tests **38/38 passed**; frontend exam flow **5/5 passed**; frontend grading **5/13 passed** (8 content-drift failures noted above); frontend production build **passed** (note: Vite still bundles `dist/assets/answers-*.js` via `loadTest.js` — to be removed in Phase 2).

## Module 01 · Overall architecture (2026-12-24)

- Recheck on 2026-12-24 confirmed all 30 menu IDs, labels and positions against Git HEAD. Headless Edge with mock APIs rendered one header and sidebar per role, expected landings and the teacher Question bank placeholder. Build passed with a writable temporary directory. Test counts and validation failures below reproduced. Git ignores the new backend library tests and local docs. Live database and full exam checks remain open.

- Implemented shared role shell, persistent student session and exam workspace, and six layered library reads. See [architecture](ARCHITECTURE.md) and the [submission risk](EXAM_SYSTEM.md). Teacher Question bank remains a placeholder.
- Backend 38/38 and frontend build passed. Frontend 9/18 passed, including all five new flow tests. The same nine baseline grading tests require missing `frontend/tests/Unit 1/config.json`. Validation emitted 1,529 package diagnostics including ID mismatches and unmatched answers. Packages unchanged.
- Headless Edge with isolated data compared menus, landings, history, themes, mobile navigation, profile controls, notifications and logout. Checked practice launch, exit, submission and result return, scheduled instructions and timed start. No manual sign-off, real database, full exam recovery, fullscreen enforcement or revision audit. Verification remains partial. Module 02 awaits explicit approval.

## Completed
- **Results, History & Reports Separated Curved-Row Layout:** Added `.portal-separated-wrap`, `.portal-separated-table` (10px row spacing, 12px curved row corners, `#EAF2FF` hover, `white-space: nowrap` cells), and `.portal-cell-truncate` in `portal.css`; applied across `ResultsOverviewPage.jsx`, `PracticeHistoryPage.jsx`, `StudentResultsPage.jsx`, `AnalysisReportPage.jsx`, and `AttemptResultPage.jsx` with Phase 1 theme tokens.
- **Exam Sessions & Batches Redesign:** Redesigned `ExamSessionsPage.jsx` with top-right `Schedule Exam` CTA (with batch selector support in `ScheduleExamModal.jsx`), 4 pastel-tinted KPI cards (`tint-info`, `tint-purple`, `tint-pending`, `tint-approved`), `List | Cards` view toggle, `#` index & sortable columns, icon-prefixed metadata, dot status pills, and inline `Eye`/`Pencil`/`More` actions; aligned `BatchesPage.jsx` to the same layout and Phase 1 theme tokens.
- **Admin Theme & Users & Approvals UI Upgrade (Phase 1):** Captured the new Navy & Primary Blue theme in `resources/ACTIVE_THEME.md` (`#A8312D` brand red, `#234C91` primary blue, `#1D4180` hover, `#14243B` navy sidebar gradient, `#F4F6FA` canvas, `#161B22` primary text, `#EAF2FF` row hover, `#DFF7E7`/`#FFF4D6`/`#FFE5E5`/`#EEF2FF` status/info tints). Updated `portal.css`, `AdminPortal.jsx`, `PortalNavbarActions.jsx`, `RefreshButton.jsx` (`compact` circular icon mode), `UsersPage.jsx` (4 pastel-tinted KPI cards, tab counts, course filter, sortable columns, icon role/status pills, inline row actions), and aligned `BatchesPage.jsx`, `TestLibraryPage.jsx`, `CategoriesPage.jsx`, and `ExamSessionsPage.jsx`.
- **Auth UI:** Split-screen `AuthPage.jsx` + `auth.css` locked to `100vh`/`100dvh` with zero outer scrolling, fixed hero image sizing (`object-fit: cover`), focus ring, and button press transition.
- **Auth & Approval Status Flow:** Added two-step OTP-verified signup (`POST /api/auth/signup/send-otp` and `POST /api/auth/signup/complete` so the user row is created only after email OTP verification), restricted login email OTP (`needsVerification`) to approved `teacher`/`admin` accounts (students log in without email OTP), and updated `Check Approval Status` in `App.jsx` to explicitly show **Pending**, **Rejected**, or **Accepted** (instructing accepted teachers to log in with email verification and letting accepted students open the Student Portal directly).
- **Auth Backend:** Signup, OTP verify/resend, login, forgot/reset password, `/me`.
- **Admin Portal:** Top navbar + sidebar shell with `UsersView` (second-row tab/search bar at 320px; individual student course `A1`/`A2` selection on approval and in Manage/Create User), `BatchesView` + dedicated `BatchDetailsPage` (`/admin/batches/:batchId` with 6 tabs: Overview, Students, Teachers, Courses & Levels, Schedule, Activity; `015_batch_management_redesign.sql` with branches, multi-course batch/member mapping, structured schedules, conflict detection & resolution modal, bulk assign, and audit logs), `CategoriesView`, `TestLibraryView`.
- **Course-Scoped Student Library:** `users.course_level` (`010_user_course_level.sql`) takes priority over batch `level` in `/api/library`, `/api/library/categories`, `/api/library/:id/bundle`, `ProfilePage`, and `StudentPracticeLibraryPage` (only shows `A1` tab, `A2` tab, or both when enrolled in both).
- **Navbar Notifications & Dark Mode:** Added `011_notifications.sql`, `/api/notifications` module (`routes → controller → service → repository`), `PortalNavbarActions` (Bell dropdown with Admin send modal for Students/Teachers/Both + unread badges/mark-read + Moon/Sun dark theme toggle), and IDE-inspired `[data-theme="dark"]` palette across `portal.css` and all 31 JSX files using CSS theme variables (Light Mode unchanged).
- **Admin & Library Backend:** User management, batch & member CRUD, category management, ZIP upload (with per-module `durations` override persisted to `config.json` + module JSONs), paper validate/publish/unpublish/archive, `PATCH /api/library/:id/durations` + `POST /api/library/bulk-action` + `ModuleDurationsEditor` & Gmail-style multi-select bulk actions (`BulkSelectHeader`) in `TestLibraryPage.jsx` & `ScheduleExamModal.jsx`, question/section edits, post-publish corrections, asset streaming.
- **User Approval & Role Assignment Flow:** Added pending/rejected approval gate in `App.jsx` (blocks portal entry until approved), `Pending Role` display for unapproved signups in `UsersPage.jsx`, 2-step Approve modal with role (`Student` / `Teacher`) + course selection and confirmation pop-up (`Are you sure...`), and moved role switching exclusively inside `Manage User`.
- **Manage & Create User + Bulk Upload:** Redesigned `Create User` and `Manage User` modals in `UsersPage.jsx` with grouped sections, strict validation (10-digit mobile, branch, course `A1`/`A2`/`B1`), diff-based **Confirm Changes** step, admin-only `roleChangeReason`, searchable multi-batch dropdown with removable chips (`×`), `batchChangeReason` targeted notifications (`014_user_targeted_notifications.sql`), `BulkUploadUsersModal` (`.csv`/`.xlsx`/`.xls` parsed on backend via `POST /api/admin/users/parse-file`, sample CSV template, fallback course/branch/password, role-separated preview, and `POST /api/admin/users/bulk`), and Gmail-style multi-select bulk actions (`BulkSelectHeader` + `POST /api/admin/users/bulk-action` for Approve, Assign Batches, Set Course, and Reject/Deactivate).
- **5s Refresh Buffer & Cooldown UI:** Added `requestBuffer.js` (`5000ms` `sessionStorage` GET buffer + in-flight deduplication, cleared on mutations/logout) wired into `api.js` & `apiClient.js`, plus shared `RefreshButton` placed exclusively in the top navbar (`PortalNavbarActions` across Admin, Teacher, and Student) displaying a muted disabled `Refresh in Ns` countdown.
- **B1 Course Support:** Added `012_add_b1_level.sql` (`users.course_level` `A1`/`A2`/`B1` + default `B1` categories), backend validation (`batches`, `users`, `library`, `upload`), and `B1` options across Admin (`CategoriesPage`, `BatchesPage`, `UsersPage`, `TestLibraryPage`), Teacher (`ScheduleExamModal`, `TestLibraryPage`), and Student (`StudentPracticeLibraryPage`, `StudentCoursesPage`).
- **Print / PDF Export Fix:** Removed global `body * { visibility: hidden; }` from `reports.css` (scoped to `body.printing-report-modal` when `InteractiveReportModal` is open) and reset Dark Mode CSS variables to dark-on-white inside `@media print` in `portal.css`, fixing blank PDF downloads on `AttemptResultPage` and `AnalysisReportPage`.
- **Frontend Architecture Restructuring:** Reorganized `frontend/src/` into role-based `pages/` (`auth`, `account`, `admin`, `teacher`, `student`, `exam`, `sessions`, `reports`), consolidated `features/exam/` (`listening/`, `writing/`, `components/`), `services/api/`, `schemas/`, and `constants/` across 49 moved files and 102 updated files.
- **Student Portal Shell:** `StudentPortal.jsx` + upgraded `StudentDashboardPage.jsx` (4 KPI cards, blue-banner `Upcoming examination` card, `Module-wise performance`, `Recommended practice for you`, and `Recent results` table); wired `Practice tests`, `My profile`, URL-synced portal routes (`/admin/*`, `/teacher/*`, `/student/*` via `usePortalRoute` so refresh keeps the current page), direct exit from tests back to Practice Tests / Assigned Exams, result "Back to Dashboard" to `/student/dashboard`, and non-destructive full-viewport exam-style **Paper Review & Revision** (`016_attempt_revisions.sql`, `StudentPaperReviewPage.jsx` using `exam-shell review-shell` split-pane layout without fullscreen lock so browser tabs/address bar stay visible, Module & `Original`/`Revision draft` version switcher, Original vs. Revised Score pills, `Show answer`/`Hide answer` lock, and bottom question palette + `Save draft` / `Check revision`).
- **Teacher Portal Shell:** `TeacherPortal.jsx` + upgraded `TeacherDashboardView.jsx` (4 KPI cards, quick action buttons, live/upcoming exam sessions table, pending writing evaluations queue, `My batches` table with avg score bars, and `Batch performance` SVG multi-series chart / module averages toggle).
- **Shared Dashboard CSS:** Reusable KPI, section card, 2-column card grid, pill, and progress bar utilities in `frontend/src/styles/portal.css`.
- **Batch Assignment Data Flow:** Implemented `GET /api/teacher/batches`, `GET /api/teacher/students`, and `GET /api/student/courses` (enriched with `effective_level`, `student_count`, `published_test_count`, `upcoming_exam_count`), plus `TeacherBatchesView`, `TeacherStudentsView`, upgraded `StudentCoursesView` batch cards (20s live sync + quick actions), `StudentDashboardView` course-scoped quick access, and live `My students` KPI count on `TeacherDashboardView`.
- **Backend Phase 1 Security & Error Handling:** Added `express-rate-limit` (`apiLimiter`, `authLimiter`), mounted `errorHandler` and JSON `404` catch-all in `app.js`, added `ConflictError`/`TooManyRequestsError` in `AppError.js`, handled Multer & PG `23505` errors + production `500` masking, enforced production `JWT_SECRET` guard in `env.js`, gated OTP logging/`devOtp` behind non-production, and added upload extension allowlist in `upload.controller.js`.
- **Backend Phase 2 Validation & Logging:** Added `zod` startup validation in `env.js`, structured JSON `utils/logger.js`, `middleware/requestId.js` (`X-Request-Id` + request completion logs), `middleware/validate.js`, and Zod schemas for `auth` (`auth.schema.js`) and `teacher` (`teacher.schema.js`).
- **Backend Phase 3 Layered Architecture & Transactions:** Added `withTransaction` in `config/db.js` and `utils/asyncHandler.js`; refactored `teacher`, `student`, and `auth` into `Routes → Controllers → Services/Repositories → DB` with transactional `verifyOtp` and `resetPassword`. Fixed `loginSchema` in `auth.schema.js` to validate `identifier` (matching frontend/controller contract).
- **Backend Phase 4 API Versioning & Testing:** Mounted `apiRouter` at both `/api/v1` (canonical) and `/api` (alias) in `app.js`; added zero-dependency `node --test` suite (`tests/auth.schema.test.js`, `tests/app.smoke.test.js`) and `npm test` script in `backend/package.json`.
- **Documentation:** All 10 canonical markdown files created/updated (`AGENTS.md`, `README.md`, `docs/*.md`).

## Pending Tasks (Recommended Order)
1. **Exam Sessions:** Admin create/manage → Teacher view → Student `Assigned exams`.
2. **Attempt Persistence & Grading:** Move exam attempts/results from client storage to PostgreSQL (`attempts` table).
3. **Writing Review:** Teacher evaluation queue + scoring/feedback API.
4. **Results, Attempt History & Analysis:** Replace remaining static dashboard KPIs/bars with real DB aggregates.

## Important Decisions
- PERN stack in JavaScript (ESM), raw SQL migrations (no ORM).
- Hybrid test storage (`test_papers` + `question_corrections` in DB, JSON/media on disk).
- Workflow: propose changes and wait for user accept/reject before editing; avoid unnecessary APIs.

## Known Issues / Notes
- **Live Dashboards & Cross-Portal Sync (`GET /api/attempts/dashboard-stats`, `StudentDashboardView.jsx`, `TeacherDashboardView.jsx`):** Replaced all remaining placeholder KPIs, next-exam cards, featured papers, and module performance bars with live PostgreSQL aggregates; added window-focus and 20s polling refresh across `StudentDashboardView`, `TeacherDashboardView`, `StudentAssignedExamsView`, `StudentResultsView`, `ResultsOverviewView`, `WritingReviewView`, `BatchesView`, `PracticeHistoryView`, and `AnalysisReportView`.
- Old `doc/` folder exists locally (gitignored) from prior step; canonical docs now live in `docs/`.
- `backend/package.json` references `seed-admin` and `seed-data` scripts — verify before running.


## Architecture Restructuring (2026-12-21)

- **Root & Database**: Added `.editorconfig`, `.prettierrc`, `eslint.config.js`, `.env.example`, and root `package.json` workspaces. Moved `backend/src/db/` to `database/` (migrations `001`–`006` preserved).
- **Backend**: Added `errors/AppError.js` and `middleware/errorHandler.js`; moved `emailService.js` to `integrations/`; split `admin/` controllers into `users/`, `batches/`, `categories/`, and `library/upload.controller.js`.
- **Frontend**: Added `lib/apiClient.js` (Axios), `app/providers.jsx` (`QueryClientProvider` + `BrowserRouter`), `layouts/` (`TopBarLayout`, `ProtectedRoute`), `features/*/api/*.api.js`, `features/*/schemas/*.schema.js` (Zod), `stores/examStore.js` (Zustand), and `components/common/StatusState.jsx`.

## Admin Portal UI Alignment (2026-12-21)
- Aligned `AdminPortal.jsx`, `TestLibraryView.jsx`, and `portal.css` with the BFF IELTS CBT reference UI: user name + `Admin portal` topbar, `Refresh` + `Log out` actions, `Teachers`/`Students` sidebar shortcuts (via `UsersView` `initialTab`), left indigo active nav accent bar, unified `.portal-panel` wrapper, pill tab counts, dot status badges with title-case labels, neutral rounded-square paper icons, `DD MMM YYYY` dates, and borderless `⋮` action buttons.

## Exam Sessions Feature (2026-12-21)
- **Database:** Added `database/migrations/007_exam_sessions.sql` (nullable `test_id`, `status`, `created_by`, `updated_at`, and indexes on `(batch_id, start_time)` and `(paper_id)`).
- **Backend:** Added layered `backend/src/modules/sessions/` (`sessions.schema.js`, `sessions.repository.js`, `sessions.service.js`, `sessions.controller.js`, `sessions.routes.js`), mounted at `/sessions` in `app.js`, and added `backend/tests/sessions.schema.test.js`.
- **Frontend:** Added `features/sessions/api/sessions.api.js`, `ScheduleExamModal.jsx` (existing uploaded test or new folder upload), `ExamSessionsView.jsx` (batch list + batch detail with count-pill tabs & status dots), and `StudentAssignedExamsView.jsx`. Wired into `AdminPortal.jsx`, `TeacherPortal.jsx`, and `StudentPortal.jsx`.

## Attempts, Writing Review & Printable Results (2026-12-21)
- **Backend:** Added layered `backend/src/modules/attempts/` (`start`, `submit-module`, `my`, `:attemptId`, `review/queue`, `:attemptId/grade-writing`), mounted at `/attempts` in `app.js`, plus `backend/tests/attempts.schema.test.js`.
- **Frontend:** Added `features/exam/api/attempts.api.js`, `ModuleTransitionPage.jsx` (manual button for practice, 15s auto-countdown for exam sessions), `AttemptResultPage.jsx` (with Print-to-PDF `@media print` rules in `portal.css`), `StudentResultsView.jsx`, and `WritingReviewView.jsx`. Wired into `TeacherPortal.jsx` (`writing`) and `StudentPortal.jsx` (`results`, `history`).

## Exam Instructions & Backend Paper Mapping (2026-12-22)
- **Backend Paper Bundle (`GET /api/library/:id/bundle`):** Added `getPaperBundle` in `backend/src/modules/library/library.controller.js` and mounted in `library.routes.js` so students can load published papers or papers assigned to their batch's active `exam_sessions` directly from `backend/data/tests/`.
- **Frontend Loader (`loadTest.js`):** Updated `loadTest` to fetch the backend paper bundle and authenticated blob assets (`/api/library/:id/assets/*`) first, falling back to static `frontend/tests/` only when not found in the backend library.
- **Exam-Only Instructions (`App.jsx`, `TestInstructionsPage.jsx`):** Skipped `TestInstructionsPage` for `mode: 'practice'` (Test Library / Practice Area) so practice tests launch directly into the module; kept `TestInstructionsPage` exclusively for `mode: 'exam'` and expanded it to display full test JSON details (all modules: Listening, Reading, Writing, Grammar, intros, sections, question/task counts, and durations).
- **Result Breakdown & Exam Attendance Timing (`AttemptResultPage.jsx`, `ExamSessionsView.jsx`, `attempts`):** Added `grammar` to `submitModuleSchema` and objective score aggregation; passed live module answers directly from `ObjectiveExam`/`WritingExam` with local fallback merge in `App.jsx`; added per-module totals (`Listening`, `Reading`, `Grammar`) and question-by-question answer verification against `answers.json` plus formatted Writing Teil 1 & Teil 2 responses in `AttemptResultPage`; fixed multi-page PDF printing in `portal.css` (`position: static` in `@media print`); deferred exam `startOrResumeAttempt` to instruction confirmation (`Start Exam`) and added `Time Taken` (`started_at` → `submitted_at`) + full result view to `ExamSessionsView`.
- **Exam Leave Prevention & Warning Tracking (`008_attempt_warnings.sql`, `009_attempts_nullable_test_id.sql`):** Added `warning_count` and `warning_events` to `attempts` and dropped legacy `NOT NULL` on `attempts.test_id` so hybrid `paper_id` exam attempts persist cleanly; added `POST /api/attempts/:attemptId/warning`; blocked leaving active exams (`ObjectiveExam`, `WritingExam`, `useFullscreenEnforcement`, `FullscreenLock`) on back button click, fullscreen exit, tab switch, or page unload with a warning popup; surfaced `Warnings` count and `Refresh` in `ExamSessionsView` attendees table and `AttemptResultPage`.
- **Teacher Writing Review Q.1/Q.2 Breakdown (`WritingReviewView.jsx`, `AttemptResultPage.jsx`, `attempts`):** Added `questionMarks` support to `grade-writing` (`attempts.schema.js`, `attempts.service.js`, `attempts.repository.js`), replaced raw JSON dump in `WritingReviewView` with structured Q.1 (Form verified against `answers.json`) and Q.2 (Free-text) cards with per-question marks and live total, and displayed Q.1/Q.2 writing marks in `AttemptResultPage`.
- **Practice History & Monthly Analysis (`PracticeHistoryView.jsx`, `AnalysisReportView.jsx`, `/attempts/history`, `/attempts/analysis`):** Implemented role-scoped Practice & Exam History (Admin: all batches/students; Teacher: assigned batches/students; Student: own attempts) and Monthly Test & Performance Analysis (Monthly Tests with date/time, attended counts, and highest-marked student; Batch-wise analysis; Student-wise analysis; Student personal performance report; printable PDF support). Wired into `AdminPortal.jsx`, `TeacherPortal.jsx`, and `StudentPortal.jsx`.
- **UI Consistency & Navigation Cleanup (`portal.css`, `AdminPortal.jsx`, `TeacherPortal.jsx`, `StudentPortal.jsx`):** Removed redundant portal-level back buttons so only contextual sub-page back buttons appear; standardized `.portal-panel` (`min-height: calc(100vh - 112px)`, `flex: 1`) across all Admin, Teacher, and Student views for uniform card height; added `useOutsideMenuClose` hook so all dropdown menus close on outside click or `Escape`; polished top-corner `.portal-profile-trigger` pill and dropdown across all 3 portals, tinted `.portal-toolbar` filter bar, gradient `.portal-table` headers with row hover, and indigo-accented `.portal-kpi-card` / `.portal-menu-dropdown` styles.
- **Search & Filters Across All Views:** Added `SearchToolbar` and role/status filters to `ResultsOverviewView`, `WritingReviewView`, `StudentAssignedExamsView`, `StudentResultsView`, `ExamSessionsView` (attendees), and `TeacherStudentsView`; upgraded `SearchToolbar` globally with search icon and clear (`×`) button; added compact `.portal-header-search` bars to `CategoriesView`, `TeacherBatchesView`, `StudentCoursesView`, and `ExamSessionsView` (batches & sessions pages).
- **User Profile & Password Management (`ProfilePage.jsx`, `PATCH /api/auth/me`, `POST /api/auth/change-password`):** Redesigned `ProfilePage` with hero header card, tabs (`Personal Information`, unified `Academic Details` for Student/Teacher/Admin, `Security`), aligned no-scroll 2-column personal & read-only institutional cards (showing Course, Batches, Teachers, Timings, and live Assigned Students count), `Account Security` shortcuts, and `Edit Profile` modal; added `My profile` to `TeacherPortal.jsx` sidebar; enforced strict 10-digit phone validation (`^\d{10}$`), email lock for students/teachers, enriched `/auth/me` with live `batches` + `teachers` + `student_count` for all roles, live mount/focus/15s refresh in `ProfilePage`, and 4s auto-dismiss notifications.

- 2026-12-25 UI parity implementation started after approval of P0–P5. Initial P0 changes use existing BFF logo in the shared header, show user/role identity, and restore token-based root typography and theme colors. IELTS untouched. Companion, remaining shell controls, page alignment and browser visual verification remain pending. This is partial implementation, not visual sign-off.

