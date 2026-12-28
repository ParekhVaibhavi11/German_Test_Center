# 06 · Proposed structure

Planning snapshot only. Python file tree and relative literal scan. I exemplars – backend/src/features/attempts/controllers/controllers.js:1, repositories/attempts.repo.js:1, services/attempts.js:1, frontend/src/pages/users/api/usersApi.js:1, frontend/src/pages/exam/ExamPage.jsx:1, frontend/src/shared/api/client.js:1. Retain G features, URLs, JavaScript modules, roles, test IDs, course levels, styling and layouts.

Resolve AGENTS.md: backend naming standards and frontend standards **before** adopting I names. Keep existing names where owner declines changes. Do not duplicate I backend middleware/config compatibility layers, legacy result routes, old doc, provider settings or IELTS content. Preserve G backend/src/core, frontend stores/layouts, approval, grammar, scheduling, revisions and reporting. Renames precede any extraction of use cases. Test after each domain. Keep controller exports and an adapter for each current HTTP interface until caller migration. Do not use bulk filesystem moves for deployed data.

## Full proposed source tree

Grouped by destination directory. Filesystem metadata only for assets. Package trees use a template, local secrets, generated artifacts and locks are excluded. Documentation disposition in 08.

|Directory|Files|
|---|---|
|.|.editorconfig, .env.example, .gitignore, .prettierrc, docker-compose.yml, eslint.config.js, package.json|
|backend|.env.example, Dockerfile, package.json|
|backend/db|migrate.js, verifyMigrations.js|
|backend/db/migrations|001_init.sql, 002_user_profile_fields.sql, 003_user_manage_fields.sql, 004_batch_timing.sql, 005_test_papers_hybrid.sql, 006_flexible_levels.sql, 007_exam_sessions.sql, 008_attempt_warnings.sql, 009_attempts_nullable_test_id.sql, 010_user_course_level.sql, 011_notifications.sql, 012_add_b1_level.sql, 013_role_change_reason.sql, 014_user_targeted_notifications.sql, 015_batch_management_redesign.sql, 016_attempt_revisions.sql, 017_notification_enhancements.sql, 018_attempt_papers.sql|
|backend/scripts/db|seedAdmin.js, seedData.js, seedTests.js|
|backend/src|app.js, server.js, start.js|
|backend/src/core/config|db.js, env.js|
|backend/src/core/errors|AppError.js|
|backend/src/core/integrations|emailService.js|
|backend/src/core/middleware|apiCacheControl.js, authMiddleware.js, errorHandler.js, rateLimiter.js, requestId.js, validate.js|
|backend/src/core/utils|asyncHandler.js, logger.js|
|backend/src/features/admin|index.js|
|backend/src/features/admin/routes|admin.routes.js|
|backend/src/features/attempts/controllers|controllers.js|
|backend/src/features/attempts|index.js|
|backend/src/features/attempts/repositories|attempts.repo.js|
|backend/src/features/attempts/routes|attempts.routes.js|
|backend/src/features/attempts/services|attempts.js|
|backend/src/features/attempts/validators|attemptsInput.js|
|backend/src/features/auth/controllers|controllers.js|
|backend/src/features/auth|index.js|
|backend/src/features/auth/repositories|auth.repo.js|
|backend/src/features/auth/routes|auth.routes.js|
|backend/src/features/auth/services|auth.js|
|backend/src/features/auth/validators|authInput.js|
|backend/src/features/batches/controllers|controllers.js|
|backend/src/features/batches/repositories|batches.repo.js|
|backend/src/features/batches/services|batches.js|
|backend/src/features/batches/validators|batchesInput.js|
|backend/src/features/categories/controllers|controllers.js|
|backend/src/features/library/controllers|controllers.js, upload.js|
|backend/src/features/library|index.js|
|backend/src/features/library/repositories|library.repo.js|
|backend/src/features/library/routes|library.routes.js|
|backend/src/features/library/services|library.js, library.package.js, packageUtils.js|
|backend/src/features/notifications/controllers|controllers.js|
|backend/src/features/notifications|index.js|
|backend/src/features/notifications/repositories|notifications.repo.js|
|backend/src/features/notifications/routes|notifications.routes.js|
|backend/src/features/notifications/services|notifications.js, presence.js|
|backend/src/features/notifications/validators|notificationsInput.js|
|backend/src/features/scoring/services|answerText.js, objectiveRows.js, paper.js, paperSlots.js, paperValidation.js|
|backend/src/features/sessions/controllers|controllers.js|
|backend/src/features/sessions|index.js|
|backend/src/features/sessions/repositories|sessions.repo.js|
|backend/src/features/sessions/routes|sessions.routes.js|
|backend/src/features/sessions/services|sessions.js|
|backend/src/features/sessions/validators|sessionsInput.js|
|backend/src/features/student/controllers|controllers.js|
|backend/src/features/student|index.js|
|backend/src/features/student/repositories|student.repo.js|
|backend/src/features/student/routes|student.routes.js|
|backend/src/features/teacher/controllers|controllers.js|
|backend/src/features/teacher|index.js|
|backend/src/features/teacher/repositories|teacher.repo.js|
|backend/src/features/teacher/routes|teacher.routes.js|
|backend/src/features/teacher/validators|teacherInput.js|
|backend/src/features/users/controllers|controllers.js|
|backend/tests/integration|app.smoke.test.js, approval.routes.test.js, attempts.schema.test.js, auth.schema.test.js, batches.schema.test.js, library.routes.test.js, library.service.test.js, notifications.schema.test.js, paperValidation.test.js, scheduled.integration.test.js, serverScoring.test.js, sessions.schema.test.js|
|frontend|.npmrc, Dockerfile, index.html, nginx.conf, package.json, vite.config.js|
|frontend/public/assets|bff-logo.png, bright-future-foundation-login.png|
|frontend/public|auth-hero.jpg|
|frontend/scripts|examFlow.test.mjs, grading.test.mjs, libraryPresentation.test.mjs, package-checks.mjs, performancePresentation.test.mjs, validate-test.mjs|
|frontend/src/app|App.jsx, providers.jsx|
|frontend/src/app/AppShell|AppShell.jsx, shell.css|
|frontend/src/app/AppShell/Header|PortalHeader.jsx, ProfileDropdown.jsx|
|frontend/src/app/AppShell/Sidebar|PortalSidebar.jsx|
|frontend/src/app/AppShell/hooks|usePortalShell.js|
|frontend/src/app/AppShell/navigation|adminNavigation.js, index.js, studentNavigation.js, teacherNavigation.js|
|frontend/src/components|DirectoryUI.jsx, PerformanceBrowse.jsx, PortalBrowse.jsx, ResourceState.jsx, ThemeToggle.css, ThemeToggle.jsx, performanceModel.js, portalModel.js|
|frontend/src/components/common|BrandMark.jsx, BulkSelectHeader.jsx, Modal.jsx, PortalNavbarActions.jsx, RefreshButton.jsx, SearchToolbar.jsx, StatusState.jsx, TestCard.jsx|
|frontend/src/components/companion|Companion.jsx, CompanionBubble.jsx, DrizzleArt.jsx, companion.css, companionActing.js, companionActing.test.js, companionApi.js, companionDrawing.js, companionFarewell.js, companionFlights.js, companionFlights.test.js, companionMood.js, companionMood.test.js, companionMotion.js, companionMotion.test.js, companionPreference.js, companionTips.js, companionTips.test.js, companionTricks.js, companionTricks.test.js, companionVapour.js|
|frontend/src|config.js, main.jsx|
|frontend/src/constants|constants.js|
|frontend/src/hooks|useAsyncResource.js, useCountdownTimer.js, useDebounce.js, useOutsideMenuClose.js, usePortalRoute.js|
|frontend/src/layouts|ProtectedRoute.jsx, TopBarLayout.jsx|
|frontend/src/pages/admin|AdminPortal.jsx, CategoriesPage.jsx|
|frontend/src/pages/analysis|AnalysisPage.jsx|
|frontend/src/pages/analysis/api|analysisApi.js|
|frontend/src/pages/analysis/components|AnalysisView.jsx, analysis-view.css|
|frontend/src/pages/analysis/hooks|useExamTrend.js|
|frontend/src/pages/auth|AuthPage.css, AuthPage.jsx, RegistrationPage.jsx|
|frontend/src/pages/auth/api|authApi.js, authSharedApi.js|
|frontend/src/pages/auth/components|BffSuccessAnimation.css, BffSuccessAnimation.jsx, ForgotPasswordForm.jsx, LoginForm.jsx, OtpInput.css, OtpInput.jsx, ResetPasswordForm.jsx, SignupForm.jsx, VerifyOTPForm.jsx|
|frontend/src/pages/auth/hooks|useAuthFlow.js|
|frontend/src/pages/auth/schemas|auth.schema.js, registration.schema.js|
|frontend/src/pages/batches|BatchDetailsPage.jsx, BatchesPage.jsx, TeacherBatchesPage.jsx|
|frontend/src/pages/batches/api|batchesApi.js|
|frontend/src/pages/batches/components|BatchActivityTab.jsx, BatchCoursesTab.jsx, BatchFormModal.jsx, BatchMembersTab.jsx, BatchOverviewTab.jsx, BatchScheduleTab.jsx, BulkAssignModal.jsx, ConflictResolutionModal.jsx, TeacherAssignmentsModal.jsx|
|frontend/src/pages/batches/schemas|batch.schema.js|
|frontend/src/pages/exam-results|ExamResultsPage.jsx, StudentResultsPage.jsx, exam-results.css|
|frontend/src/pages/exam-results/api|examResultsApi.js|
|frontend/src/pages/exam-results/components|BatchesScreen.jsx, DirectoryControls.jsx, RosterScreen.jsx, SessionsScreen.jsx|
|frontend/src/pages/exam-results/utils|resultDisplay.js|
|frontend/src/pages/exam|ExamPage.jsx, LegacyHomePage.jsx, ModuleTransitionPage.jsx, TestInstructionsPage.jsx|
|frontend/src/pages/exam/api|attemptsApi.js|
|frontend/src/pages/exam/components/audio|ListeningStartOverlay.jsx, RestrictedAudioPlayer.jsx|
|frontend/src/pages/exam/components/banners|ExamNotice.jsx, GuidanceBanner.jsx, ReadingTimeBanner.jsx|
|frontend/src/pages/exam/components/dialogs|AttemptConfirmDialog.jsx, FullscreenLock.jsx, QuestionPalette.jsx|
|frontend/src/pages/exam/components|exam-presentation.css|
|frontend/src/pages/exam/components/highlight|PassageHighlighter.jsx|
|frontend/src/pages/exam/components/questions/ChoiceQuestion|ChoiceQuestion.jsx|
|frontend/src/pages/exam/components/questions/ConversationOrderingQuestion|ConversationOrderingQuestion.jsx|
|frontend/src/pages/exam/components/questions/CrosswordQuestion|CrosswordQuestion.jsx|
|frontend/src/pages/exam/components/questions/DialogueWordBankQuestion|DialogueWordBankQuestion.jsx|
|frontend/src/pages/exam/components/questions/ImageChoiceQuestion|ImageChoiceQuestion.jsx|
|frontend/src/pages/exam/components/questions/ImageDialogueRowQuestion|ImageDialogueRowQuestion.jsx|
|frontend/src/pages/exam/components/questions/ImageGridInputsQuestion|ImageGridInputsQuestion.jsx|
|frontend/src/pages/exam/components/questions/ImageOrderingDropQuestion|ImageOrderingDropQuestion.jsx|
|frontend/src/pages/exam/components/questions/InstructionBlock|InstructionBlock.jsx|
|frontend/src/pages/exam/components/questions/MatchingQuestion|MatchingQuestion.jsx|
|frontend/src/pages/exam/components/questions/MultiTextInputQuestion|MultiTextInputQuestion.jsx|
|frontend/src/pages/exam/components/questions/NoteCompletionQuestion|NoteCompletionQuestion.jsx|
|frontend/src/pages/exam/components/questions/NoticeChoiceQuestion|NoticeChoiceQuestion.jsx|
|frontend/src/pages/exam/components/questions|QuestionBlock.jsx, questionRegistry.js|
|frontend/src/pages/exam/components/questions/SectionLabel|SectionLabel.jsx|
|frontend/src/pages/exam/components/questions/SentenceGapsQuestion|SentenceGapsQuestion.jsx|
|frontend/src/pages/exam/components/questions/SourceChoiceQuestion|SourceChoiceQuestion.jsx|
|frontend/src/pages/exam/components/questions/TextInputQuestion|TextInputQuestion.jsx|
|frontend/src/pages/exam/components/questions/WordSearchQuestion|WordSearchQuestion.jsx|
|frontend/src/pages/exam/components/runner|ExamRunner.jsx, PassagePanel.jsx|
|frontend/src/pages/exam/components/toolbar|SectionMeta.jsx|
|frontend/src/pages/exam/components/writing|StructuredWritingPart.jsx, WritingExam.jsx, WritingPart1.jsx, WritingPart2.jsx|
|frontend/src/pages/exam/hooks|useExamAttempt.js, useExamFlow.js, useExamSubmission.js, useFullscreenEnforcement.js|
|frontend/src/pages/exam/utils|audioHelpers.js|
|frontend/src/pages/library|LibraryPage.css, LibraryPage.jsx|
|frontend/src/pages/library/api|catalogApi.js|
|frontend/src/pages/library/components|ModuleDurationsEditor.jsx, PaperDetails.jsx, PapersTable.jsx|
|frontend/src/pages/library/utils|libraryPresentation.js|
|frontend/src/pages/notifications|NotificationCenter.css, NotificationsPage.jsx|
|frontend/src/pages/practice-history|PracticeHistoryPage.jsx, constants.js|
|frontend/src/pages/practice-history/api|historyApi.js|
|frontend/src/pages/practice-history/components|Metric.jsx, PracticeCard.jsx, PracticeDetail.jsx, PracticeHistoryView.jsx, PracticeModulePages.jsx|
|frontend/src/pages/practice-history/hooks|usePracticeSummary.js|
|frontend/src/pages/practice-history/utils|historyModel.js|
|frontend/src/pages/practice-review|PracticeReview.jsx|
|frontend/src/pages/practice|PracticePage.jsx, TestSelectionPage.jsx, practice-cards.css, practice-layout.css|
|frontend/src/pages/practice/components|ModulePicker.jsx, PaperCard.jsx|
|frontend/src/pages/profile|ProfilePage.css, ProfilePage.jsx|
|frontend/src/pages/reports/components|InteractiveReportModal.jsx|
|frontend/src/pages/results|WritingReviewPage.jsx, constants.js|
|frontend/src/pages/results/components|MarkingPanel.jsx, ModuleCell.jsx, QuestionReview.jsx, ResultDetail.jsx, ResultOverview.jsx, ScoreBadges.jsx, marking-panel.css, question-review.css, result-detail.css, score-badges.css, score-ring.css|
|frontend/src/pages/results/utils|resultReports.js|
|frontend/src/pages/sessions|ExamSessionsPage.jsx|
|frontend/src/pages/sessions/api|sessionsApi.js|
|frontend/src/pages/sessions/components|BatchSessions.jsx, ScheduleExamModal.jsx, SessionBatches.jsx, SessionRoster.jsx, StudentSessions.jsx, session-roster.css|
|frontend/src/pages/student|StudentPortal.jsx|
|frontend/src/pages/teacher|TeacherPortal.jsx|
|frontend/src/pages/users|TeacherStudentsPage.jsx, UsersPage.jsx, constants.js|
|frontend/src/pages/users/api|adminApi.js|
|frontend/src/pages/users/components|BulkUploadUsersModal.jsx, UsersTable.jsx|
|frontend/src/services/adapters|storageAdapter.js|
|frontend/src/services|api.js, attemptService.js, loadTest.js, testService.js|
|frontend/src/shared/api|client.js, queryCache.js, requestBuffer.js|
|frontend/src/shared/styles|audio.css, base.css, catalog.css, dashboard.css, directory.css, exam.css, index.css, parity.css, performance-adapters.css, performance.css, portal.css, questions.css, reports.css, tokens.css, writing.css|
|frontend/src/shared/styles/legacy|performance-base.css, performance-history.css, performance-responsive.css|
|frontend/src/stores|examStore.js|
|frontend/src/utils|answerText.js, exportCsv.js, formatters.js, fullscreen.js, liquidTransition.js, objectiveRows.js, paperSlots.js, paperValidation.js, report.js, storage.js, time.js, trie.js|

## Content roots and config

Current | Proposed | Reason | Consumers
---|---|---|---
frontend/tests/index.json and each package | German-tests/index.json and German-tests/{stable-id}/{version}/config.json, assets/, listening/, reading/, grammar/, writing/ | I IELTS-tests pattern, private import source. Preserve questions.json, tasks.json, answers.json, opaque media and manifests | seedTests.js:8, frontend/src/services/loadTest.js:1 (replace direct index import with scoped catalog first), frontend/scripts, Vite deny list, test fixtures, deployment exclusions
backend/data/tests | persistent TESTS_ROOT/{stable-id}/{version}/ outside web root | versioned runtime files, no overwrite | packageUtils.js:8, start.js:8, Docker volumes, resolver, backups
docs and tooling | 08 disposition | keep governance and unresolved history | AGENTS.md and links

## Per-file mapping

Incoming relative literals are candidates. For every moved file also recalculate its own relative imports, CSS URLs, barrel exports, aliases, tests and import.meta.url paths. Dynamic paths UNVERIFIED. Rename migrations by directory only. Preserve checksums and filenames. Check ESM package boundary change when moving database scripts. Build the Docker context with the new paths before cutover.

|Current|Proposed|Reason|Import or config impact|
|---|---|---|---|
|.editorconfig|.editorconfig|retain|retain, update outgoing paths if moved dependency|
|.env.example|.env.example|retain|retain, update outgoing paths if moved dependency|
|.gitignore|.gitignore|retain|retain, update outgoing paths if moved dependency|
|.prettierrc|.prettierrc|retain|retain, update outgoing paths if moved dependency|
|docker-compose.yml|docker-compose.yml|retain|retain, update outgoing paths if moved dependency|
|eslint.config.js|eslint.config.js|retain|retain, update outgoing paths if moved dependency|
|package.json|package.json|retain|retain, update outgoing paths if moved dependency|
|backend/.env.example|backend/.env.example|retain|retain, update outgoing paths if moved dependency|
|backend/Dockerfile|backend/Dockerfile|retain|retain, update outgoing paths if moved dependency|
|backend/package.json|backend/package.json|retain|retain, update outgoing paths if moved dependency|
|backend/src/app.js|backend/src/app.js|retain|retain, update outgoing paths if moved dependency|
|backend/src/server.js|backend/src/server.js|retain|retain, update outgoing paths if moved dependency|
|backend/src/start.js|backend/src/start.js|retain|retain, update outgoing paths if moved dependency|
|backend/src/core/config/db.js|backend/src/core/config/db.js|retain|retain, update outgoing paths if moved dependency|
|backend/src/core/config/env.js|backend/src/core/config/env.js|retain|retain, update outgoing paths if moved dependency|
|backend/src/core/errors/AppError.js|backend/src/core/errors/AppError.js|retain|retain, update outgoing paths if moved dependency|
|backend/src/core/integrations/emailService.js|backend/src/core/integrations/emailService.js|retain|retain, update outgoing paths if moved dependency|
|backend/src/core/middleware/apiCacheControl.js|backend/src/core/middleware/apiCacheControl.js|retain|retain, update outgoing paths if moved dependency|
|backend/src/core/middleware/authMiddleware.js|backend/src/core/middleware/authMiddleware.js|retain|retain, update outgoing paths if moved dependency|
|backend/src/core/middleware/errorHandler.js|backend/src/core/middleware/errorHandler.js|retain|retain, update outgoing paths if moved dependency|
|backend/src/core/middleware/rateLimiter.js|backend/src/core/middleware/rateLimiter.js|retain|retain, update outgoing paths if moved dependency|
|backend/src/core/middleware/requestId.js|backend/src/core/middleware/requestId.js|retain|retain, update outgoing paths if moved dependency|
|backend/src/core/middleware/validate.js|backend/src/core/middleware/validate.js|retain|retain, update outgoing paths if moved dependency|
|backend/src/core/utils/asyncHandler.js|backend/src/core/utils/asyncHandler.js|retain|retain, update outgoing paths if moved dependency|
|backend/src/core/utils/logger.js|backend/src/core/utils/logger.js|retain|retain, update outgoing paths if moved dependency|
|backend/src/features/admin/index.js|backend/src/features/admin/index.js|domain ownership|retain, update outgoing paths if moved dependency|
|backend/src/features/admin/routes/admin.routes.js|backend/src/features/admin/routes/admin.routes.js|domain ownership|retain, update outgoing paths if moved dependency|
|backend/src/features/attempts/index.js|backend/src/features/attempts/index.js|domain ownership|retain, update outgoing paths if moved dependency|
|backend/src/features/attempts/controllers/attempts.controller.js|backend/src/features/attempts/controllers/controllers.js|I controller, repo, validator and service naming|backend/src/features/attempts/routes/attempts.routes.js:4|
|backend/src/features/attempts/repositories/attempts.repository.js|backend/src/features/attempts/repositories/attempts.repo.js|I controller, repo, validator and service naming|backend/src/features/attempts/services/attempts.service.js:4|
|backend/src/features/attempts/routes/attempts.routes.js|backend/src/features/attempts/routes/attempts.routes.js|domain ownership|retain, update outgoing paths if moved dependency|
|backend/src/features/attempts/schemas/attempts.schema.js|backend/src/features/attempts/validators/attemptsInput.js|I controller, repo, validator and service naming|backend/src/features/attempts/routes/attempts.routes.js:16, backend/tests/attempts.schema.test.js:9|
|backend/src/features/attempts/services/attempts.service.js|backend/src/features/attempts/services/attempts.js|I controller, repo, validator and service naming|backend/src/features/attempts/controllers/attempts.controller.js:2|
|backend/src/features/auth/index.js|backend/src/features/auth/index.js|domain ownership|retain, update outgoing paths if moved dependency|
|backend/src/features/auth/controllers/auth.controller.js|backend/src/features/auth/controllers/controllers.js|I controller, repo, validator and service naming|backend/src/features/auth/routes/auth.routes.js:14|
|backend/src/features/auth/repositories/auth.repository.js|backend/src/features/auth/repositories/auth.repo.js|I controller, repo, validator and service naming|backend/src/features/auth/services/auth.service.js:28|
|backend/src/features/auth/routes/auth.routes.js|backend/src/features/auth/routes/auth.routes.js|domain ownership|retain, update outgoing paths if moved dependency|
|backend/src/features/auth/schemas/auth.schema.js|backend/src/features/auth/validators/authInput.js|I controller, repo, validator and service naming|backend/src/features/auth/routes/auth.routes.js:28, backend/tests/auth.schema.test.js:8|
|backend/src/features/auth/services/auth.service.js|backend/src/features/auth/services/auth.js|I controller, repo, validator and service naming|backend/src/features/auth/controllers/auth.controller.js:14|
|backend/src/features/batches/controllers/batches.controller.js|backend/src/features/batches/controllers/controllers.js|I controller, repo, validator and service naming|backend/src/features/admin/routes/admin.routes.js:29|
|backend/src/features/batches/repositories/batches.repository.js|backend/src/features/batches/repositories/batches.repo.js|I controller, repo, validator and service naming|backend/src/features/batches/services/batches.service.js:12|
|backend/src/features/batches/schemas/batches.schema.js|backend/src/features/batches/validators/batchesInput.js|I controller, repo, validator and service naming|backend/src/features/admin/routes/admin.routes.js:42, backend/tests/batches.schema.test.js:8|
|backend/src/features/batches/services/batches.service.js|backend/src/features/batches/services/batches.js|I controller, repo, validator and service naming|backend/src/features/batches/controllers/batches.controller.js:16|
|backend/src/features/categories/controllers/categories.controller.js|backend/src/features/categories/controllers/controllers.js|I controller, repo, validator and service naming|backend/src/features/admin/routes/admin.routes.js:49|
|backend/src/features/library/index.js|backend/src/features/library/index.js|domain ownership|retain, update outgoing paths if moved dependency|
|backend/src/features/library/controllers/library.controller.js|backend/src/features/library/controllers/controllers.js|I controller, repo, validator and service naming|backend/src/features/library/routes/library.routes.js:23|
|backend/src/features/library/controllers/upload.controller.js|backend/src/features/library/controllers/upload.js|I controller, repo, validator and service naming|backend/src/features/admin/routes/admin.routes.js:50|
|backend/src/features/library/repositories/library.repository.js|backend/src/features/library/repositories/library.repo.js|I controller, repo, validator and service naming|backend/src/features/library/services/library.service.js:2|
|backend/src/features/library/routes/library.routes.js|backend/src/features/library/routes/library.routes.js|domain ownership|retain, update outgoing paths if moved dependency|
|backend/src/features/library/services/library.package.js|backend/src/features/library/services/library.package.js|domain ownership|retain, update outgoing paths if moved dependency|
|backend/src/features/library/services/library.service.js|backend/src/features/library/services/library.js|I controller, repo, validator and service naming|backend/src/features/attempts/services/attempts.service.js:7, backend/src/features/library/controllers/library.controller.js:5, backend/tests/library.service.test.js:11|
|backend/src/features/library/services/packageUtils.js|backend/src/features/library/services/packageUtils.js|domain ownership|retain, update outgoing paths if moved dependency|
|backend/src/features/notifications/index.js|backend/src/features/notifications/index.js|domain ownership|retain, update outgoing paths if moved dependency|
|backend/src/features/notifications/controllers/notifications.controller.js|backend/src/features/notifications/controllers/controllers.js|I controller, repo, validator and service naming|backend/src/features/notifications/routes/notifications.routes.js:4|
|backend/src/features/notifications/repositories/notifications.repository.js|backend/src/features/notifications/repositories/notifications.repo.js|I controller, repo, validator and service naming|backend/src/features/notifications/services/notifications.service.js:2|
|backend/src/features/notifications/routes/notifications.routes.js|backend/src/features/notifications/routes/notifications.routes.js|domain ownership|retain, update outgoing paths if moved dependency|
|backend/src/features/notifications/schemas/notifications.schema.js|backend/src/features/notifications/validators/notificationsInput.js|I controller, repo, validator and service naming|backend/src/features/notifications/routes/notifications.routes.js:5, backend/tests/notifications.schema.test.js:6|
|backend/src/features/notifications/services/notifications.service.js|backend/src/features/notifications/services/notifications.js|I controller, repo, validator and service naming|backend/src/features/notifications/controllers/notifications.controller.js:2|
|backend/src/features/notifications/services/presence.js|backend/src/features/notifications/services/presence.js|domain ownership|retain, update outgoing paths if moved dependency|
|backend/src/features/scoring/answerText.js|backend/src/features/scoring/services/answerText.js|I controller, repo, validator and service naming|backend/src/features/scoring/objectiveRows.js:1, backend/src/features/scoring/paperValidation.js:1|
|backend/src/features/scoring/objectiveRows.js|backend/src/features/scoring/services/objectiveRows.js|I controller, repo, validator and service naming|backend/src/features/scoring/paper.js:1|
|backend/src/features/scoring/paper.js|backend/src/features/scoring/services/paper.js|I controller, repo, validator and service naming|backend/src/features/attempts/services/attempts.service.js:8, backend/src/features/library/services/library.service.js:4, backend/tests/serverScoring.test.js:3|
|backend/src/features/scoring/paperSlots.js|backend/src/features/scoring/services/paperSlots.js|I controller, repo, validator and service naming|backend/src/features/scoring/paperValidation.js:2|
|backend/src/features/scoring/paperValidation.js|backend/src/features/scoring/services/paperValidation.js|I controller, repo, validator and service naming|backend/src/features/library/services/packageUtils.js:2, backend/src/features/scoring/paper.js:2|
|backend/src/features/sessions/index.js|backend/src/features/sessions/index.js|domain ownership|retain, update outgoing paths if moved dependency|
|backend/src/features/sessions/controllers/sessions.controller.js|backend/src/features/sessions/controllers/controllers.js|I controller, repo, validator and service naming|backend/src/features/sessions/routes/sessions.routes.js:4|
|backend/src/features/sessions/repositories/sessions.repository.js|backend/src/features/sessions/repositories/sessions.repo.js|I controller, repo, validator and service naming|backend/src/features/sessions/services/sessions.service.js:3|
|backend/src/features/sessions/routes/sessions.routes.js|backend/src/features/sessions/routes/sessions.routes.js|domain ownership|retain, update outgoing paths if moved dependency|
|backend/src/features/sessions/schemas/sessions.schema.js|backend/src/features/sessions/validators/sessionsInput.js|I controller, repo, validator and service naming|backend/src/features/sessions/routes/sessions.routes.js:12, backend/tests/sessions.schema.test.js:3|
|backend/src/features/sessions/services/sessions.service.js|backend/src/features/sessions/services/sessions.js|I controller, repo, validator and service naming|backend/src/features/sessions/controllers/sessions.controller.js:2|
|backend/src/features/student/index.js|backend/src/features/student/index.js|domain ownership|retain, update outgoing paths if moved dependency|
|backend/src/features/student/controllers/student.controller.js|backend/src/features/student/controllers/controllers.js|I controller, repo, validator and service naming|backend/src/features/student/routes/student.routes.js:3|
|backend/src/features/student/repositories/student.repository.js|backend/src/features/student/repositories/student.repo.js|I controller, repo, validator and service naming|backend/src/features/student/controllers/student.controller.js:2|
|backend/src/features/student/routes/student.routes.js|backend/src/features/student/routes/student.routes.js|domain ownership|retain, update outgoing paths if moved dependency|
|backend/src/features/teacher/index.js|backend/src/features/teacher/index.js|domain ownership|retain, update outgoing paths if moved dependency|
|backend/src/features/teacher/controllers/teacher.controller.js|backend/src/features/teacher/controllers/controllers.js|I controller, repo, validator and service naming|backend/src/features/teacher/routes/teacher.routes.js:4|
|backend/src/features/teacher/repositories/teacher.repository.js|backend/src/features/teacher/repositories/teacher.repo.js|I controller, repo, validator and service naming|backend/src/features/teacher/controllers/teacher.controller.js:5|
|backend/src/features/teacher/routes/teacher.routes.js|backend/src/features/teacher/routes/teacher.routes.js|domain ownership|retain, update outgoing paths if moved dependency|
|backend/src/features/teacher/schemas/teacher.schema.js|backend/src/features/teacher/validators/teacherInput.js|I controller, repo, validator and service naming|backend/src/features/teacher/routes/teacher.routes.js:5|
|backend/src/features/users/controllers/users.controller.js|backend/src/features/users/controllers/controllers.js|I controller, repo, validator and service naming|backend/src/features/admin/routes/admin.routes.js:13|
|backend/tests/app.smoke.test.js|backend/tests/integration/app.smoke.test.js|I integration harness|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|backend/tests/approval.routes.test.js|backend/tests/integration/approval.routes.test.js|I integration harness|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|backend/tests/attempts.schema.test.js|backend/tests/integration/attempts.schema.test.js|I integration harness|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|backend/tests/auth.schema.test.js|backend/tests/integration/auth.schema.test.js|I integration harness|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|backend/tests/batches.schema.test.js|backend/tests/integration/batches.schema.test.js|I integration harness|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|backend/tests/library.routes.test.js|backend/tests/integration/library.routes.test.js|I integration harness|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|backend/tests/library.service.test.js|backend/tests/integration/library.service.test.js|I integration harness|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|backend/tests/notifications.schema.test.js|backend/tests/integration/notifications.schema.test.js|I integration harness|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|backend/tests/paperValidation.test.js|backend/tests/integration/paperValidation.test.js|I integration harness|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|backend/tests/scheduled.integration.test.js|backend/tests/integration/scheduled.integration.test.js|I integration harness|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|backend/tests/serverScoring.test.js|backend/tests/integration/serverScoring.test.js|I integration harness|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|backend/tests/sessions.schema.test.js|backend/tests/integration/sessions.schema.test.js|I integration harness|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|database/migrate.js|backend/db/migrate.js|I backend/db and scripts/db|backend/src/start.js:6, backend/tests/scheduled.integration.test.js:10, database/verifyMigrations.js:7 + package scripts, Dockerfile, Compose, relative fixture paths|
|database/seedAdmin.js|backend/scripts/db/seedAdmin.js|I backend/db and scripts/db|database/verifyMigrations.js:40 + package scripts, Dockerfile, Compose, relative fixture paths|
|database/seedData.js|backend/scripts/db/seedData.js|I backend/db and scripts/db|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|database/seedTests.js|backend/scripts/db/seedTests.js|I backend/db and scripts/db|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|database/verifyMigrations.js|backend/db/verifyMigrations.js|I backend/db and scripts/db|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|database/migrations/001_init.sql|backend/db/migrations/001_init.sql|I backend/db and scripts/db|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|database/migrations/002_user_profile_fields.sql|backend/db/migrations/002_user_profile_fields.sql|I backend/db and scripts/db|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|database/migrations/003_user_manage_fields.sql|backend/db/migrations/003_user_manage_fields.sql|I backend/db and scripts/db|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|database/migrations/004_batch_timing.sql|backend/db/migrations/004_batch_timing.sql|I backend/db and scripts/db|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|database/migrations/005_test_papers_hybrid.sql|backend/db/migrations/005_test_papers_hybrid.sql|I backend/db and scripts/db|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|database/migrations/006_flexible_levels.sql|backend/db/migrations/006_flexible_levels.sql|I backend/db and scripts/db|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|database/migrations/007_exam_sessions.sql|backend/db/migrations/007_exam_sessions.sql|I backend/db and scripts/db|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|database/migrations/008_attempt_warnings.sql|backend/db/migrations/008_attempt_warnings.sql|I backend/db and scripts/db|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|database/migrations/009_attempts_nullable_test_id.sql|backend/db/migrations/009_attempts_nullable_test_id.sql|I backend/db and scripts/db|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|database/migrations/010_user_course_level.sql|backend/db/migrations/010_user_course_level.sql|I backend/db and scripts/db|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|database/migrations/011_notifications.sql|backend/db/migrations/011_notifications.sql|I backend/db and scripts/db|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|database/migrations/012_add_b1_level.sql|backend/db/migrations/012_add_b1_level.sql|I backend/db and scripts/db|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|database/migrations/013_role_change_reason.sql|backend/db/migrations/013_role_change_reason.sql|I backend/db and scripts/db|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|database/migrations/014_user_targeted_notifications.sql|backend/db/migrations/014_user_targeted_notifications.sql|I backend/db and scripts/db|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|database/migrations/015_batch_management_redesign.sql|backend/db/migrations/015_batch_management_redesign.sql|I backend/db and scripts/db|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|database/migrations/016_attempt_revisions.sql|backend/db/migrations/016_attempt_revisions.sql|I backend/db and scripts/db|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|database/migrations/017_notification_enhancements.sql|backend/db/migrations/017_notification_enhancements.sql|I backend/db and scripts/db|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|database/migrations/018_attempt_papers.sql|backend/db/migrations/018_attempt_papers.sql|I backend/db and scripts/db|check dynamic references + package scripts, Dockerfile, Compose, relative fixture paths|
|frontend/.npmrc|frontend/.npmrc|retain|retain, update outgoing paths if moved dependency|
|frontend/Dockerfile|frontend/Dockerfile|retain|retain, update outgoing paths if moved dependency|
|frontend/index.html|frontend/index.html|retain|retain, update outgoing paths if moved dependency|
|frontend/nginx.conf|frontend/nginx.conf|retain|retain, update outgoing paths if moved dependency|
|frontend/package.json|frontend/package.json|retain|retain, update outgoing paths if moved dependency|
|frontend/vite.config.js|frontend/vite.config.js|retain|retain, update outgoing paths if moved dependency|
|frontend/public/auth-hero.jpg|frontend/public/auth-hero.jpg|retain|retain, update outgoing paths if moved dependency|
|frontend/public/assets/bff-logo.png|frontend/public/assets/bff-logo.png|retain|retain, update outgoing paths if moved dependency|
|frontend/public/assets/bright-future-foundation-login.png|frontend/public/assets/bright-future-foundation-login.png|retain|retain, update outgoing paths if moved dependency|
|frontend/scripts/examFlow.test.mjs|frontend/scripts/examFlow.test.mjs|retain|retain, update outgoing paths if moved dependency|
|frontend/scripts/grading.test.mjs|frontend/scripts/grading.test.mjs|retain|retain, update outgoing paths if moved dependency|
|frontend/scripts/libraryPresentation.test.mjs|frontend/scripts/libraryPresentation.test.mjs|retain|retain, update outgoing paths if moved dependency|
|frontend/scripts/package-checks.mjs|frontend/scripts/package-checks.mjs|retain|retain, update outgoing paths if moved dependency|
|frontend/scripts/performancePresentation.test.mjs|frontend/scripts/performancePresentation.test.mjs|retain|retain, update outgoing paths if moved dependency|
|frontend/scripts/validate-test.mjs|frontend/scripts/validate-test.mjs|retain|retain, update outgoing paths if moved dependency|
|frontend/src/main.jsx|frontend/src/main.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/app/App.jsx|frontend/src/app/App.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/app/config.js|frontend/src/config.js|I config location|frontend/src/components/common/BrandMark.jsx:2, frontend/src/pages/exam/LegacyHomePage.jsx:3, frontend/src/pages/exam/components/runner/ExamRunner.jsx:5, frontend/src/pages/exam/components/writing/WritingExam.jsx:5|
|frontend/src/app/providers.jsx|frontend/src/app/providers.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/app/AppShell/AppShell.jsx|frontend/src/app/AppShell/AppShell.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/app/AppShell/shell.css|frontend/src/app/AppShell/shell.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/app/AppShell/Header/PortalHeader.jsx|frontend/src/app/AppShell/Header/PortalHeader.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/app/AppShell/Header/ProfileDropdown.jsx|frontend/src/app/AppShell/Header/ProfileDropdown.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/app/AppShell/Sidebar/PortalSidebar.jsx|frontend/src/app/AppShell/Sidebar/PortalSidebar.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/app/AppShell/hooks/usePortalShell.js|frontend/src/app/AppShell/hooks/usePortalShell.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/app/AppShell/navigation/adminNavigation.js|frontend/src/app/AppShell/navigation/adminNavigation.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/app/AppShell/navigation/index.js|frontend/src/app/AppShell/navigation/index.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/app/AppShell/navigation/studentNavigation.js|frontend/src/app/AppShell/navigation/studentNavigation.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/app/AppShell/navigation/teacherNavigation.js|frontend/src/app/AppShell/navigation/teacherNavigation.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/DirectoryUI.jsx|frontend/src/components/DirectoryUI.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/PerformanceBrowse.jsx|frontend/src/components/PerformanceBrowse.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/PortalBrowse.jsx|frontend/src/components/PortalBrowse.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/ResourceState.jsx|frontend/src/components/ResourceState.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/ThemeToggle.css|frontend/src/components/ThemeToggle.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/ThemeToggle.jsx|frontend/src/components/ThemeToggle.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/performanceModel.js|frontend/src/components/performanceModel.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/portalModel.js|frontend/src/components/portalModel.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/common/BrandMark.jsx|frontend/src/components/common/BrandMark.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/common/BulkSelectHeader.jsx|frontend/src/components/common/BulkSelectHeader.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/common/Modal.jsx|frontend/src/components/common/Modal.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/common/PortalNavbarActions.jsx|frontend/src/components/common/PortalNavbarActions.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/common/RefreshButton.jsx|frontend/src/components/common/RefreshButton.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/common/SearchToolbar.jsx|frontend/src/components/common/SearchToolbar.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/common/StatusState.jsx|frontend/src/components/common/StatusState.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/common/TestCard.jsx|frontend/src/components/common/TestCard.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/companion/Companion.jsx|frontend/src/components/companion/Companion.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/companion/CompanionBubble.jsx|frontend/src/components/companion/CompanionBubble.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/companion/DrizzleArt.jsx|frontend/src/components/companion/DrizzleArt.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/companion/companion.css|frontend/src/components/companion/companion.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/companion/companionActing.js|frontend/src/components/companion/companionActing.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/companion/companionActing.test.js|frontend/src/components/companion/companionActing.test.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/companion/companionApi.js|frontend/src/components/companion/companionApi.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/companion/companionDrawing.js|frontend/src/components/companion/companionDrawing.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/companion/companionFarewell.js|frontend/src/components/companion/companionFarewell.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/companion/companionFlights.js|frontend/src/components/companion/companionFlights.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/companion/companionFlights.test.js|frontend/src/components/companion/companionFlights.test.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/companion/companionMood.js|frontend/src/components/companion/companionMood.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/companion/companionMood.test.js|frontend/src/components/companion/companionMood.test.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/companion/companionMotion.js|frontend/src/components/companion/companionMotion.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/companion/companionMotion.test.js|frontend/src/components/companion/companionMotion.test.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/companion/companionPreference.js|frontend/src/components/companion/companionPreference.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/companion/companionTips.js|frontend/src/components/companion/companionTips.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/companion/companionTips.test.js|frontend/src/components/companion/companionTips.test.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/companion/companionTricks.js|frontend/src/components/companion/companionTricks.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/companion/companionTricks.test.js|frontend/src/components/companion/companionTricks.test.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/components/companion/companionVapour.js|frontend/src/components/companion/companionVapour.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/constants/constants.js|frontend/src/constants/constants.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/features/batches/api/batches.api.js|frontend/src/pages/batches/api/batchesApi.js|I page ownership|frontend/src/components/PerformanceBrowse.jsx:5, frontend/src/features/batches/components/BatchCoursesTab.jsx:3, frontend/src/features/batches/components/BatchMembersTab.jsx:3, frontend/src/features/batches/components/BatchScheduleTab.jsx:3, frontend/src/features/batches/components/BulkAssignModal.jsx:3, frontend/src/features/batches/components/TeacherAssignmentsModal.jsx:3, frontend/src/pages/batches/BatchDetailsPage.jsx:14, frontend/src/pages/batches/BatchesPage.jsx:12|
|frontend/src/features/batches/components/BatchActivityTab.jsx|frontend/src/pages/batches/components/BatchActivityTab.jsx|I page ownership|frontend/src/pages/batches/BatchDetailsPage.jsx:19|
|frontend/src/features/batches/components/BatchCoursesTab.jsx|frontend/src/pages/batches/components/BatchCoursesTab.jsx|I page ownership|frontend/src/pages/batches/BatchDetailsPage.jsx:17|
|frontend/src/features/batches/components/BatchFormModal.jsx|frontend/src/pages/batches/components/BatchFormModal.jsx|I page ownership|frontend/src/pages/batches/BatchDetailsPage.jsx:15, frontend/src/pages/batches/BatchesPage.jsx:13|
|frontend/src/features/batches/components/BatchMembersTab.jsx|frontend/src/pages/batches/components/BatchMembersTab.jsx|I page ownership|frontend/src/pages/batches/BatchDetailsPage.jsx:16|
|frontend/src/features/batches/components/BatchOverviewTab.jsx|frontend/src/pages/batches/components/BatchOverviewTab.jsx|I page ownership|check dynamic references|
|frontend/src/features/batches/components/BatchScheduleTab.jsx|frontend/src/pages/batches/components/BatchScheduleTab.jsx|I page ownership|frontend/src/pages/batches/BatchDetailsPage.jsx:18|
|frontend/src/features/batches/components/BulkAssignModal.jsx|frontend/src/pages/batches/components/BulkAssignModal.jsx|I page ownership|frontend/src/features/batches/components/BatchMembersTab.jsx:4|
|frontend/src/features/batches/components/ConflictResolutionModal.jsx|frontend/src/pages/batches/components/ConflictResolutionModal.jsx|I page ownership|frontend/src/features/batches/components/BatchMembersTab.jsx:5, frontend/src/features/batches/components/BatchScheduleTab.jsx:5|
|frontend/src/features/batches/components/TeacherAssignmentsModal.jsx|frontend/src/pages/batches/components/TeacherAssignmentsModal.jsx|I page ownership|frontend/src/pages/batches/BatchesPage.jsx:14|
|frontend/src/features/batches/schemas/batch.schema.js|frontend/src/pages/batches/schemas/batch.schema.js|I page ownership|frontend/src/features/batches/components/BatchFormModal.jsx:3, frontend/src/features/batches/components/BatchScheduleTab.jsx:4|
|frontend/src/features/exam/ExamWorkspace.jsx|frontend/src/pages/exam/ExamPage.jsx|I page ownership|frontend/src/app/App.jsx:8|
|frontend/src/features/exam/hooks/useExamAttempt.js|frontend/src/pages/exam/hooks/useExamAttempt.js|I page ownership|frontend/src/features/exam/hooks/useExamFlow.js:4|
|frontend/src/features/exam/hooks/useExamFlow.js|frontend/src/pages/exam/hooks/useExamFlow.js|I page ownership|frontend/src/app/App.jsx:9|
|frontend/src/features/exam/hooks/useExamSubmission.js|frontend/src/pages/exam/hooks/useExamSubmission.js|I page ownership|frontend/src/features/exam/hooks/useExamFlow.js:5|
|frontend/src/features/exam/hooks/useFullscreenEnforcement.js|frontend/src/pages/exam/hooks/useFullscreenEnforcement.js|I page ownership|frontend/src/pages/exam/components/runner/ExamRunner.jsx:7, frontend/src/pages/exam/components/writing/WritingExam.jsx:7|
|frontend/src/features/library/components/ModuleDurationsEditor.jsx|frontend/src/pages/library/components/ModuleDurationsEditor.jsx|I page ownership|frontend/src/features/sessions/ScheduleExamModal.jsx:9, frontend/src/pages/library/LibraryPage.jsx:27|
|frontend/src/features/reports/InteractiveReportModal.jsx|frontend/src/pages/reports/components/InteractiveReportModal.jsx|I page ownership|frontend/src/pages/exam/LegacyHomePage.jsx:6|
|frontend/src/features/sessions/ScheduleExamModal.jsx|frontend/src/pages/sessions/components/ScheduleExamModal.jsx|I page ownership|frontend/src/pages/sessions/ExamSessionsPage.jsx:27|
|frontend/src/features/users/components/BulkUploadUsersModal.jsx|frontend/src/pages/users/components/BulkUploadUsersModal.jsx|I page ownership|frontend/src/pages/users/UsersPage.jsx:33|
|frontend/src/hooks/useAsyncResource.js|frontend/src/hooks/useAsyncResource.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/hooks/useCountdownTimer.js|frontend/src/hooks/useCountdownTimer.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/hooks/useDebounce.js|frontend/src/hooks/useDebounce.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/hooks/useOutsideMenuClose.js|frontend/src/hooks/useOutsideMenuClose.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/hooks/usePortalRoute.js|frontend/src/hooks/usePortalRoute.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/layouts/ProtectedRoute.jsx|frontend/src/layouts/ProtectedRoute.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/layouts/TopBarLayout.jsx|frontend/src/layouts/TopBarLayout.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/admin/AdminPortal.jsx|frontend/src/pages/admin/AdminPortal.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/admin/CategoriesPage.jsx|frontend/src/pages/admin/CategoriesPage.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/analysis/AnalysisPage.jsx|frontend/src/pages/analysis/AnalysisPage.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/analysis/api/analysisApi.js|frontend/src/pages/analysis/api/analysisApi.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/analysis/components/AnalysisView.jsx|frontend/src/pages/analysis/components/AnalysisView.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/analysis/components/analysis-view.css|frontend/src/pages/analysis/components/analysis-view.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/analysis/hooks/useExamTrend.js|frontend/src/pages/analysis/hooks/useExamTrend.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/auth/AuthPage.css|frontend/src/pages/auth/AuthPage.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/auth/AuthPage.jsx|frontend/src/pages/auth/AuthPage.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/auth/RegistrationPage.jsx|frontend/src/pages/auth/RegistrationPage.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/auth/api/authApi.js|frontend/src/pages/auth/api/authApi.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/auth/components/BffSuccessAnimation.css|frontend/src/pages/auth/components/BffSuccessAnimation.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/auth/components/BffSuccessAnimation.jsx|frontend/src/pages/auth/components/BffSuccessAnimation.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/auth/components/ForgotPasswordForm.jsx|frontend/src/pages/auth/components/ForgotPasswordForm.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/auth/components/LoginForm.jsx|frontend/src/pages/auth/components/LoginForm.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/auth/components/OtpInput.css|frontend/src/pages/auth/components/OtpInput.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/auth/components/OtpInput.jsx|frontend/src/pages/auth/components/OtpInput.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/auth/components/ResetPasswordForm.jsx|frontend/src/pages/auth/components/ResetPasswordForm.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/auth/components/SignupForm.jsx|frontend/src/pages/auth/components/SignupForm.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/auth/components/VerifyOTPForm.jsx|frontend/src/pages/auth/components/VerifyOTPForm.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/auth/hooks/useAuthFlow.js|frontend/src/pages/auth/hooks/useAuthFlow.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/batches/BatchDetailsPage.jsx|frontend/src/pages/batches/BatchDetailsPage.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/batches/BatchesPage.jsx|frontend/src/pages/batches/BatchesPage.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/batches/TeacherBatchesPage.jsx|frontend/src/pages/batches/TeacherBatchesPage.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/LegacyHomePage.jsx|frontend/src/pages/exam/LegacyHomePage.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/ModuleTransitionPage.jsx|frontend/src/pages/exam/ModuleTransitionPage.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/TestInstructionsPage.jsx|frontend/src/pages/exam/TestInstructionsPage.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/exam-presentation.css|frontend/src/pages/exam/components/exam-presentation.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/audio/ListeningStartOverlay.jsx|frontend/src/pages/exam/components/audio/ListeningStartOverlay.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/audio/RestrictedAudioPlayer.jsx|frontend/src/pages/exam/components/audio/RestrictedAudioPlayer.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/banners/ExamNotice.jsx|frontend/src/pages/exam/components/banners/ExamNotice.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/banners/GuidanceBanner.jsx|frontend/src/pages/exam/components/banners/GuidanceBanner.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/banners/ReadingTimeBanner.jsx|frontend/src/pages/exam/components/banners/ReadingTimeBanner.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/dialogs/AttemptConfirmDialog.jsx|frontend/src/pages/exam/components/dialogs/AttemptConfirmDialog.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/dialogs/FullscreenLock.jsx|frontend/src/pages/exam/components/dialogs/FullscreenLock.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/dialogs/QuestionPalette.jsx|frontend/src/pages/exam/components/dialogs/QuestionPalette.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/highlight/PassageHighlighter.jsx|frontend/src/pages/exam/components/highlight/PassageHighlighter.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/questions/QuestionBlock.jsx|frontend/src/pages/exam/components/questions/QuestionBlock.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/questions/questionRegistry.js|frontend/src/pages/exam/components/questions/questionRegistry.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/questions/ChoiceQuestion/ChoiceQuestion.jsx|frontend/src/pages/exam/components/questions/ChoiceQuestion/ChoiceQuestion.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/questions/ConversationOrderingQuestion/ConversationOrderingQuestion.jsx|frontend/src/pages/exam/components/questions/ConversationOrderingQuestion/ConversationOrderingQuestion.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/questions/CrosswordQuestion/CrosswordQuestion.jsx|frontend/src/pages/exam/components/questions/CrosswordQuestion/CrosswordQuestion.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/questions/DialogueWordBankQuestion/DialogueWordBankQuestion.jsx|frontend/src/pages/exam/components/questions/DialogueWordBankQuestion/DialogueWordBankQuestion.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/questions/ImageChoiceQuestion/ImageChoiceQuestion.jsx|frontend/src/pages/exam/components/questions/ImageChoiceQuestion/ImageChoiceQuestion.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/questions/ImageDialogueRowQuestion/ImageDialogueRowQuestion.jsx|frontend/src/pages/exam/components/questions/ImageDialogueRowQuestion/ImageDialogueRowQuestion.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/questions/ImageGridInputsQuestion/ImageGridInputsQuestion.jsx|frontend/src/pages/exam/components/questions/ImageGridInputsQuestion/ImageGridInputsQuestion.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/questions/ImageOrderingDropQuestion/ImageOrderingDropQuestion.jsx|frontend/src/pages/exam/components/questions/ImageOrderingDropQuestion/ImageOrderingDropQuestion.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/questions/InstructionBlock/InstructionBlock.jsx|frontend/src/pages/exam/components/questions/InstructionBlock/InstructionBlock.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/questions/MatchingQuestion/MatchingQuestion.jsx|frontend/src/pages/exam/components/questions/MatchingQuestion/MatchingQuestion.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/questions/MultiTextInputQuestion/MultiTextInputQuestion.jsx|frontend/src/pages/exam/components/questions/MultiTextInputQuestion/MultiTextInputQuestion.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/questions/NoteCompletionQuestion/NoteCompletionQuestion.jsx|frontend/src/pages/exam/components/questions/NoteCompletionQuestion/NoteCompletionQuestion.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/questions/NoticeChoiceQuestion/NoticeChoiceQuestion.jsx|frontend/src/pages/exam/components/questions/NoticeChoiceQuestion/NoticeChoiceQuestion.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/questions/SectionLabel/SectionLabel.jsx|frontend/src/pages/exam/components/questions/SectionLabel/SectionLabel.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/questions/SentenceGapsQuestion/SentenceGapsQuestion.jsx|frontend/src/pages/exam/components/questions/SentenceGapsQuestion/SentenceGapsQuestion.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/questions/SourceChoiceQuestion/SourceChoiceQuestion.jsx|frontend/src/pages/exam/components/questions/SourceChoiceQuestion/SourceChoiceQuestion.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/questions/TextInputQuestion/TextInputQuestion.jsx|frontend/src/pages/exam/components/questions/TextInputQuestion/TextInputQuestion.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/questions/WordSearchQuestion/WordSearchQuestion.jsx|frontend/src/pages/exam/components/questions/WordSearchQuestion/WordSearchQuestion.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/runner/ExamRunner.jsx|frontend/src/pages/exam/components/runner/ExamRunner.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/runner/PassagePanel.jsx|frontend/src/pages/exam/components/runner/PassagePanel.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/toolbar/SectionMeta.jsx|frontend/src/pages/exam/components/toolbar/SectionMeta.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/writing/StructuredWritingPart.jsx|frontend/src/pages/exam/components/writing/StructuredWritingPart.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/writing/WritingExam.jsx|frontend/src/pages/exam/components/writing/WritingExam.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/writing/WritingPart1.jsx|frontend/src/pages/exam/components/writing/WritingPart1.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/components/writing/WritingPart2.jsx|frontend/src/pages/exam/components/writing/WritingPart2.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam/utils/audioHelpers.js|frontend/src/pages/exam/utils/audioHelpers.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam-results/ExamResultsPage.jsx|frontend/src/pages/exam-results/ExamResultsPage.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam-results/StudentResultsPage.jsx|frontend/src/pages/exam-results/StudentResultsPage.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam-results/exam-results.css|frontend/src/pages/exam-results/exam-results.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam-results/api/examResultsApi.js|frontend/src/pages/exam-results/api/examResultsApi.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam-results/components/BatchesScreen.jsx|frontend/src/pages/exam-results/components/BatchesScreen.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam-results/components/DirectoryControls.jsx|frontend/src/pages/exam-results/components/DirectoryControls.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam-results/components/RosterScreen.jsx|frontend/src/pages/exam-results/components/RosterScreen.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam-results/components/SessionsScreen.jsx|frontend/src/pages/exam-results/components/SessionsScreen.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/exam-results/utils/resultDisplay.js|frontend/src/pages/exam-results/utils/resultDisplay.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/library/LibraryPage.css|frontend/src/pages/library/LibraryPage.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/library/LibraryPage.jsx|frontend/src/pages/library/LibraryPage.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/library/components/PaperDetails.jsx|frontend/src/pages/library/components/PaperDetails.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/library/components/PapersTable.jsx|frontend/src/pages/library/components/PapersTable.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/library/utils/libraryPresentation.js|frontend/src/pages/library/utils/libraryPresentation.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/notifications/NotificationCenter.css|frontend/src/pages/notifications/NotificationCenter.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/notifications/NotificationsPage.jsx|frontend/src/pages/notifications/NotificationsPage.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/practice/PracticePage.jsx|frontend/src/pages/practice/PracticePage.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/practice/TestSelectionPage.jsx|frontend/src/pages/practice/TestSelectionPage.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/practice/practice-cards.css|frontend/src/pages/practice/practice-cards.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/practice/practice-layout.css|frontend/src/pages/practice/practice-layout.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/practice/components/ModulePicker.jsx|frontend/src/pages/practice/components/ModulePicker.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/practice/components/PaperCard.jsx|frontend/src/pages/practice/components/PaperCard.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/practice-history/PracticeHistoryPage.jsx|frontend/src/pages/practice-history/PracticeHistoryPage.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/practice-history/constants.js|frontend/src/pages/practice-history/constants.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/practice-history/api/historyApi.js|frontend/src/pages/practice-history/api/historyApi.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/practice-history/components/Metric.jsx|frontend/src/pages/practice-history/components/Metric.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/practice-history/components/PracticeCard.jsx|frontend/src/pages/practice-history/components/PracticeCard.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/practice-history/components/PracticeDetail.jsx|frontend/src/pages/practice-history/components/PracticeDetail.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/practice-history/components/PracticeHistoryView.jsx|frontend/src/pages/practice-history/components/PracticeHistoryView.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/practice-history/components/PracticeModulePages.jsx|frontend/src/pages/practice-history/components/PracticeModulePages.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/practice-history/hooks/usePracticeSummary.js|frontend/src/pages/practice-history/hooks/usePracticeSummary.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/practice-history/utils/historyModel.js|frontend/src/pages/practice-history/utils/historyModel.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/practice-review/PracticeReview.jsx|frontend/src/pages/practice-review/PracticeReview.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/profile/ProfilePage.css|frontend/src/pages/profile/ProfilePage.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/profile/ProfilePage.jsx|frontend/src/pages/profile/ProfilePage.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/results/WritingReviewPage.jsx|frontend/src/pages/results/WritingReviewPage.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/results/constants.js|frontend/src/pages/results/constants.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/results/components/MarkingPanel.jsx|frontend/src/pages/results/components/MarkingPanel.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/results/components/ModuleCell.jsx|frontend/src/pages/results/components/ModuleCell.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/results/components/QuestionReview.jsx|frontend/src/pages/results/components/QuestionReview.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/results/components/ResultDetail.jsx|frontend/src/pages/results/components/ResultDetail.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/results/components/ResultOverview.jsx|frontend/src/pages/results/components/ResultOverview.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/results/components/ScoreBadges.jsx|frontend/src/pages/results/components/ScoreBadges.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/results/components/marking-panel.css|frontend/src/pages/results/components/marking-panel.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/results/components/question-review.css|frontend/src/pages/results/components/question-review.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/results/components/result-detail.css|frontend/src/pages/results/components/result-detail.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/results/components/score-badges.css|frontend/src/pages/results/components/score-badges.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/results/components/score-ring.css|frontend/src/pages/results/components/score-ring.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/results/utils/resultReports.js|frontend/src/pages/results/utils/resultReports.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/sessions/ExamSessionsPage.jsx|frontend/src/pages/sessions/ExamSessionsPage.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/sessions/components/BatchSessions.jsx|frontend/src/pages/sessions/components/BatchSessions.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/sessions/components/SessionBatches.jsx|frontend/src/pages/sessions/components/SessionBatches.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/sessions/components/SessionRoster.jsx|frontend/src/pages/sessions/components/SessionRoster.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/sessions/components/StudentSessions.jsx|frontend/src/pages/sessions/components/StudentSessions.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/sessions/components/session-roster.css|frontend/src/pages/sessions/components/session-roster.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/student/StudentPortal.jsx|frontend/src/pages/student/StudentPortal.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/teacher/TeacherPortal.jsx|frontend/src/pages/teacher/TeacherPortal.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/users/TeacherStudentsPage.jsx|frontend/src/pages/users/TeacherStudentsPage.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/users/UsersPage.jsx|frontend/src/pages/users/UsersPage.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/users/constants.js|frontend/src/pages/users/constants.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/pages/users/components/UsersTable.jsx|frontend/src/pages/users/components/UsersTable.jsx|retain|retain, update outgoing paths if moved dependency|
|frontend/src/schemas/auth.schema.js|frontend/src/pages/auth/schemas/auth.schema.js|form ownership|frontend/src/pages/auth/hooks/useAuthFlow.js:3|
|frontend/src/schemas/registration.schema.js|frontend/src/pages/auth/schemas/registration.schema.js|form ownership|check dynamic references|
|frontend/src/services/attemptService.js|frontend/src/services/attemptService.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/services/loadTest.js|frontend/src/services/loadTest.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/services/testService.js|frontend/src/services/testService.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/services/adapters/storageAdapter.js|frontend/src/services/adapters/storageAdapter.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/shared/api/admin.api.js|frontend/src/pages/users/api/adminApi.js|client and compatibility adapters|check dynamic references|
|frontend/src/shared/api/api.js|frontend/src/services/api.js|client and compatibility adapters|frontend/src/app/App.jsx:5, frontend/src/components/PerformanceBrowse.jsx:2, frontend/src/components/common/PortalNavbarActions.jsx:4, frontend/src/features/batches/api/batches.api.js:1, frontend/src/features/sessions/ScheduleExamModal.jsx:4, frontend/src/features/users/components/BulkUploadUsersModal.jsx:3, frontend/src/pages/admin/CategoriesPage.jsx:3, frontend/src/pages/auth/api/authApi.js:1, frontend/src/pages/auth/hooks/useAuthFlow.js:2, frontend/src/pages/batches/TeacherBatchesPage.jsx:3, frontend/src/pages/library/LibraryPage.jsx:17, frontend/src/pages/library/components/PaperDetails.jsx:3, frontend/src/pages/notifications/NotificationsPage.jsx:15, frontend/src/pages/practice/PracticePage.jsx:3, frontend/src/pages/users/TeacherStudentsPage.jsx:2, frontend/src/pages/users/UsersPage.jsx:24, frontend/src/services/loadTest.js:2|
|frontend/src/shared/api/apiClient.js|frontend/src/shared/api/client.js|client and compatibility adapters|frontend/src/pages/analysis/api/analysisApi.js:1, frontend/src/pages/profile/ProfilePage.jsx:3, frontend/src/shared/api/admin.api.js:1, frontend/src/shared/api/attempts.api.js:1, frontend/src/shared/api/auth.api.js:1, frontend/src/shared/api/catalog.api.js:1, frontend/src/shared/api/sessions.api.js:1|
|frontend/src/shared/api/attempts.api.js|frontend/src/pages/exam/api/attemptsApi.js|client and compatibility adapters|frontend/src/components/PerformanceBrowse.jsx:3, frontend/src/components/companion/companionApi.js:1, frontend/src/features/exam/hooks/useExamAttempt.js:2, frontend/src/features/exam/hooks/useExamSubmission.js:3, frontend/src/pages/exam-results/api/examResultsApi.js:8, frontend/src/pages/practice-history/api/historyApi.js:1, frontend/src/pages/practice-review/PracticeReview.jsx:18, frontend/src/pages/results/WritingReviewPage.jsx:4, frontend/src/pages/results/components/MarkingPanel.jsx:2|
|frontend/src/shared/api/auth.api.js|frontend/src/pages/auth/api/authSharedApi.js|client and compatibility adapters|check dynamic references|
|frontend/src/shared/api/catalog.api.js|frontend/src/pages/library/api/catalogApi.js|client and compatibility adapters|check dynamic references|
|frontend/src/shared/api/queryCache.js|frontend/src/shared/api/queryCache.js|client and compatibility adapters|retain, update outgoing paths if moved dependency|
|frontend/src/shared/api/requestBuffer.js|frontend/src/shared/api/requestBuffer.js|client and compatibility adapters|retain, update outgoing paths if moved dependency|
|frontend/src/shared/api/sessions.api.js|frontend/src/pages/sessions/api/sessionsApi.js|client and compatibility adapters|frontend/src/app/AppShell/AppShell.jsx:2, frontend/src/components/PerformanceBrowse.jsx:4, frontend/src/features/sessions/ScheduleExamModal.jsx:5, frontend/src/pages/exam-results/api/examResultsApi.js:7, frontend/src/pages/sessions/ExamSessionsPage.jsx:39, frontend/src/pages/sessions/components/StudentSessions.jsx:4|
|frontend/src/shared/styles/audio.css|frontend/src/shared/styles/audio.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/shared/styles/base.css|frontend/src/shared/styles/base.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/shared/styles/catalog.css|frontend/src/shared/styles/catalog.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/shared/styles/dashboard.css|frontend/src/shared/styles/dashboard.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/shared/styles/directory.css|frontend/src/shared/styles/directory.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/shared/styles/exam.css|frontend/src/shared/styles/exam.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/shared/styles/index.css|frontend/src/shared/styles/index.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/shared/styles/parity.css|frontend/src/shared/styles/parity.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/shared/styles/performance-adapters.css|frontend/src/shared/styles/performance-adapters.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/shared/styles/performance.css|frontend/src/shared/styles/performance.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/shared/styles/portal.css|frontend/src/shared/styles/portal.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/shared/styles/questions.css|frontend/src/shared/styles/questions.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/shared/styles/reports.css|frontend/src/shared/styles/reports.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/shared/styles/tokens.css|frontend/src/shared/styles/tokens.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/shared/styles/writing.css|frontend/src/shared/styles/writing.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/shared/styles/legacy/performance-base.css|frontend/src/shared/styles/legacy/performance-base.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/shared/styles/legacy/performance-history.css|frontend/src/shared/styles/legacy/performance-history.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/shared/styles/legacy/performance-responsive.css|frontend/src/shared/styles/legacy/performance-responsive.css|retain|retain, update outgoing paths if moved dependency|
|frontend/src/stores/examStore.js|frontend/src/stores/examStore.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/utils/answerText.js|frontend/src/utils/answerText.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/utils/exportCsv.js|frontend/src/utils/exportCsv.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/utils/formatters.js|frontend/src/utils/formatters.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/utils/fullscreen.js|frontend/src/utils/fullscreen.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/utils/liquidTransition.js|frontend/src/utils/liquidTransition.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/utils/objectiveRows.js|frontend/src/utils/objectiveRows.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/utils/paperSlots.js|frontend/src/utils/paperSlots.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/utils/paperValidation.js|frontend/src/utils/paperValidation.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/utils/report.js|frontend/src/utils/report.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/utils/storage.js|frontend/src/utils/storage.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/utils/time.js|frontend/src/utils/time.js|retain|retain, update outgoing paths if moved dependency|
|frontend/src/utils/trie.js|frontend/src/utils/trie.js|retain|retain, update outgoing paths if moved dependency|
