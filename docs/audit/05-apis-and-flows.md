# 05 · HTTP contracts and flows

Static registration scan. G backend/src/app.js:27–65, I backend/src/app.js:66–92 mount both /api and /api/v1. Prepend either to feature paths. Health paths are literal. Source shorthand in backend/src/features/domain/routes unless legacy. UI paths relative to frontend/src. A admin, T teacher, S student, approved = all three with account approval. Role column gives route minimum plus known service restrictions. Exact effective scopes, optional fields, response envelopes and transaction-specific SQL are UNVERIFIED unless tested in 02. Handler names label response operations. Brackets show possible fields found in controller and service returns, including nested and internal fields. They are not a wire schema. SQL candidates follow static function references where resolvable, with domain fallbacks. Tables are static domain SQL candidates, narrowed for G, excluding common auth users reads. UI gives first matching path expression, possibly shared by multiple methods. No match is a review candidate, never proof of dead code.

## German_Test_Center · 92 registrations

|Method|Path|Role floor|Request or schema|Response / operation|Tables or domain below|Caller candidate|Concern|Route evidence|
|---|---|---|---|---|---|---|---|---|
|GET|/admin/users|A|path/query batchId, q, role, status|users [users]|batch_members, batches, branches, teacher_branches, users|features/batches/api/batches.api.js:65|—|admin/routes/admin.routes.js:57|
|POST|/admin/users|A|createUser payload branchId, courseLevel, email, mobile, name, password, qualification, role, status, username|createUser [A2, _, numbers, user]|branches, teacher_branches, users|features/batches/api/batches.api.js:65|—|admin/routes/admin.routes.js:58|
|POST|/admin/users/parse-file|A|file upload|parseUsersFile [users]|file parser|features/users/components/BulkUploadUsersModal.jsx:63|—|admin/routes/admin.routes.js:59|
|POST|/admin/users/bulk|A|bulkCreateUsers payload defaultBranchId, defaultCourseLevel, defaultPassword, users|bulkCreateUsers|branches, teacher_branches, users|features/users/components/BulkUploadUsersModal.jsx:90|—|admin/routes/admin.routes.js:60|
|POST|/admin/users/bulk-action|A|bulkUserAction payload action, batchIds, courseLevel, mode, reason, role, userIds|bulkUserAction [A2]|batch_members, batches, notifications, users|pages/users/UsersPage.jsx:286|—|admin/routes/admin.routes.js:61|
|PATCH|/admin/users/:id|A|updateUser payload address, batchChangeReason, batchIds, courseLevel, email, mobile, name, qualification, role, roleChangeReason, status, subject, username|updateUser [A2, _, numbers, user]|batch_members, batches, notifications, users|pages/users/UsersPage.jsx:560|—|admin/routes/admin.routes.js:62|
|PATCH|/admin/users/:id/status|A|updateUserStatus payload courseLevel, role, status|updateUserStatus [A2, user]|users|pages/users/UsersPage.jsx:358|—|admin/routes/admin.routes.js:63|
|PATCH|/admin/users/:id/role|A|updateUserRole payload role|updateUserRole [user]|users|pages/users/UsersPage.jsx:392|—|admin/routes/admin.routes.js:64|
|GET|/admin/branches|A|path/query|listBranches [branches]|branches|features/batches/api/batches.api.js:4|—|admin/routes/admin.routes.js:66|
|GET|/admin/courses/levels|A|path/query|listCourseLevels [levels]|batch_courses, batches, test_categories|features/batches/api/batches.api.js:5|—|admin/routes/admin.routes.js:67|
|GET|/admin/batches|A|listBatchesQuery (query,search,branchId,level,status,page,limit)|batches + summary/page when admin|batch_courses, batch_members, batches, branches, users|features/batches/api/batches.api.js:14|—|admin/routes/admin.routes.js:69|
|GET|/admin/batches/:id|A|batchIdParam (params,id,daysOfWeek)|getBatch [batch]|batch_audit_logs, batch_courses, batch_member_courses, batch_members, batch_schedules, batches, branches, users|features/batches/api/batches.api.js:16|—|admin/routes/admin.routes.js:70|
|POST|/admin/batches|A|createBatch (body,name,branchId,levels,capacity,description,timing)|createBatch [batch]|batch_audit_logs, batch_courses, batch_member_courses, batch_members, batch_schedules, batches, branches, users|features/batches/api/batches.api.js:14|—|admin/routes/admin.routes.js:71|
|PATCH|/admin/batches/:id|A|updateBatch (body,name,branchId,levels,capacity,description,timing,is_active,status)|updateBatch [batch]|batch_audit_logs, batch_courses, batch_member_courses, batch_members, batch_schedules, batches, branches, users|features/batches/api/batches.api.js:16|—|admin/routes/admin.routes.js:72|
|PUT|/admin/batches/:id/courses|A|updateCourses (body,levels)|updateCourses [batch]|batch_audit_logs, batch_courses, batch_member_courses, batch_members, batch_schedules, batches, branches, users|features/batches/api/batches.api.js:28|—|admin/routes/admin.routes.js:73|
|POST|/admin/batches/:id/schedules|A|createSchedule (body,daysOfWeek,overrideConflict,reason)|createSchedule [batch]|batch_audit_logs, batch_courses, batch_member_courses, batch_members, batch_schedules, batches, branches, users|features/batches/api/batches.api.js:33|—|admin/routes/admin.routes.js:74|
|DELETE|/admin/batches/:id/schedules/:scheduleId|A|deleteSchedule (params,id,scheduleId)|deleteSchedule [batch]|batch_audit_logs, batch_courses, batch_member_courses, batch_members, batch_schedules, batches, branches, users|features/batches/api/batches.api.js:38|—|admin/routes/admin.routes.js:75|
|POST|/admin/batches/:id/members|A|assignMember (body,userId,memberRole,levels,overrideConflict,removeConflictingBatchIds,reason)|addBatchMember [batch, levels, message, name, userId]|batch_audit_logs, batch_courses, batch_member_courses, batch_members, batch_schedules, batches, branches, teacher_branches, users|features/batches/api/batches.api.js:42|—|admin/routes/admin.routes.js:76|
|POST|/admin/batches/:id/members/bulk|A|bulkAssign (body,memberRole,userIds,levels,overrideConflict,reason)|bulkAssignMembers [levels, name, userId]|batch_audit_logs, batch_courses, batch_member_courses, batch_members, batch_schedules, batches, branches, teacher_branches, users|features/batches/api/batches.api.js:47|—|admin/routes/admin.routes.js:77|
|PATCH|/admin/batches/:id/members/:userId/courses|A|updateMemberCourses (params,id,userId,body,levels)|updateMemberCourses [batch]|batches, batch_members, batch_member_courses|features/batches/api/batches.api.js:52|—|admin/routes/admin.routes.js:78|
|DELETE|/admin/batches/:id/members/:userId|A|removeMember (params,id,userId,query,reason)|removeBatchMember [batch, message]|batch_audit_logs, batch_courses, batch_member_courses, batch_members, batch_schedules, batches, branches, users|shared/api/admin.api.js:14|—|admin/routes/admin.routes.js:79|
|GET|/admin/categories|A|path/query|categories [categories]|test_categories, test_papers|pages/admin/CategoriesPage.jsx:56|—|admin/routes/admin.routes.js:81|
|POST|/admin/categories|A|createCategory payload level, name|createCategory [category]|test_categories|pages/admin/CategoriesPage.jsx:56|—|admin/routes/admin.routes.js:82|
|PATCH|/admin/categories/:id|A|updateCategory payload level, name|updateCategory [category]|test_categories|pages/admin/CategoriesPage.jsx:173|—|admin/routes/admin.routes.js:83|
|DELETE|/admin/categories/:id|A|path/query|deleteCategory [message]|test_categories|pages/admin/CategoriesPage.jsx:191|—|admin/routes/admin.routes.js:84|
|PUT|/admin/categories/:id/tests|A|assignCategoryTests payload testIds|assignCategoryTests [message]|test_papers|pages/admin/CategoriesPage.jsx:218|—|admin/routes/admin.routes.js:85|
|POST|/admin/upload-test|A|file upload categoryId, durations, id, level, name, replacesTestId|uploadTestPackage [name, paper, validation]|test_papers|features/sessions/ScheduleExamModal.jsx:127|—|admin/routes/admin.routes.js:87|
|POST|/attempts/start|S owner|startAttempt (paperId,sessionId,mode,targetModule)|attempt, resumed (200/201) [attempt, resumed]|attempt_papers, attempts, batch_members, batches, exam_sessions, question_corrections, test_papers, users|shared/api/attempts.api.js:4|—|attempts/routes/attempts.routes.js:22|
|POST|/attempts/:attemptId/submit-module|S owner|attemptIdParam, submitModule (attemptId, module,responses)|attempt receipt [attempt]|attempt_papers, attempts|shared/api/attempts.api.js:8|—|attempts/routes/attempts.routes.js:23|
|GET|/attempts/my|student|path/query|attempts [attempts]|attempts, test_papers|shared/api/attempts.api.js:12|—|attempts/routes/attempts.routes.js:28|
|GET|/attempts/:attemptId/paper|approved|attemptIdParam (attemptId)|candidate paper / review [attempt]|attempt_papers, attempt_revisions, attempts, batch_members, batches, exam_sessions, test_papers, users|services/loadTest.js:148|—|attempts/routes/attempts.routes.js:29|
|GET|/attempts/all|admin, teacher|path/query|attempts [attempts]|attempts, batch_members, batches, exam_sessions, test_papers, users|shared/api/attempts.api.js:16|—|attempts/routes/attempts.routes.js:30|
|GET|/attempts/history|approved|historyQuery (batchId,studentId,mode,month,search)|history rows [attempts, filters, month, monthEnd, monthStart]|attempts, batch_members, batches, exam_sessions, test_papers, users|shared/api/attempts.api.js:46|validation mismatch|attempts/routes/attempts.routes.js:31|
|GET|/attempts/analysis|approved|analysisQuery (month,batchId,studentId)|aggregates [month, monthEnd, monthStart]|attempts, batch_members, batches, exam_sessions, test_papers, users|shared/api/attempts.api.js:56|validation mismatch|attempts/routes/attempts.routes.js:32|
|GET|/attempts/exam-trend|approved|analysisQuery (month,batchId,studentId)|trend [results]|attempts, batch_members, exam_sessions, test_papers|pages/analysis/api/analysisApi.js:5|validation mismatch|attempts/routes/attempts.routes.js:33|
|GET|/attempts/review/queue|teacher, admin|path/query|getReviewQueue [queue]|attempts, batch_members, batches, exam_sessions, test_papers, users|shared/api/attempts.api.js:24|—|attempts/routes/attempts.routes.js:34|
|GET|/attempts/:attemptId|approved|attemptIdParam (attemptId)|getAttempt [attempt]|attempts, batch_members, batches, exam_sessions, test_papers, users|shared/api/attempts.api.js:20|validation mismatch|attempts/routes/attempts.routes.js:39|
|POST|/attempts/:attemptId/warning|approved|attemptIdParam, recordWarning (attemptId, reason)|recordWarning [attempt]|attempts, batches, exam_sessions, test_papers, users|shared/api/attempts.api.js:36|validation mismatch|attempts/routes/attempts.routes.js:44|
|PATCH|/attempts/:attemptId/grade-writing|teacher, admin|attemptIdParam, gradeWriting (attemptId, writingScore,writingMax,writingFeedback,questionMarks,id,label,score,maxScore)|gradeWriting [attempt]|attempts, batch_members, batches, exam_sessions, test_papers, users|shared/api/attempts.api.js:28|validation mismatch|attempts/routes/attempts.routes.js:50|
|PATCH|/attempts/:attemptId/grade-speaking|teacher, admin|attemptIdParam, gradeSpeaking (attemptId, speakingScore,speakingMax,speakingFeedback)|gradeSpeaking [attempt]|attempts, batch_members, batches, exam_sessions, test_papers, users|shared/api/attempts.api.js:32|validation mismatch|attempts/routes/attempts.routes.js:57|
|GET|/attempts/:attemptId/revision|student|attemptIdParam (attemptId)|getRevision [attempt, revision, rows]|attempt_papers, attempt_revisions, attempts, batch_members, batches, exam_sessions, test_papers, users|shared/api/attempts.api.js:60|validation mismatch|attempts/routes/attempts.routes.js:64|
|POST|/attempts/:attemptId/revision/reveal|student|attemptIdParam, revealRevision (attemptId, module,questionId)|revealRevision|attempts, attempt_revisions, attempt_papers|shared/api/attempts.api.js:64|—|attempts/routes/attempts.routes.js:70|
|PUT|/attempts/:attemptId/revision|student|attemptIdParam, saveRevision (attemptId, module,responses)|saveRevision|attempts, attempt_revisions, attempt_papers|shared/api/attempts.api.js:68|—|attempts/routes/attempts.routes.js:76|
|POST|/auth/signup|public flow|signup (body,username,name,email,mobile,qualification,password)|signup [message, token, user]|users|shared/api/auth.api.js:6|—|auth/routes/auth.routes.js:32|
|POST|/auth/signup/send-otp|public flow|signup (body,username,name,email,mobile,qualification,password)|signupSendOtp|users|pages/auth/api/authApi.js:11|—|auth/routes/auth.routes.js:33|
|POST|/auth/signup/complete|public flow|completeSignup (body,signupToken,otp)|signupComplete [message, token, user]|users|pages/auth/api/authApi.js:18|—|auth/routes/auth.routes.js:34|
|POST|/auth/verify-otp|public flow|verifyOtp (body,email,otp,purpose)|verifyOtp [email, id, is_verified, message, mobile, name, qualification, role, status, token, user, username]|otp_tokens, users|pages/auth/api/authApi.js:25|—|auth/routes/auth.routes.js:35|
|POST|/auth/resend-otp|public flow|resendOtp (body,email,purpose)|resendOtp [message]|otp_tokens, users|pages/auth/api/authApi.js:46|—|auth/routes/auth.routes.js:36|
|POST|/auth/login|public flow|login (body,identifier,password)|staff verification challenge or identity + token [email, id, is_verified, mobile, name, needsVerification, qualification, role, status, token, user, username]|otp_tokens, users|pages/auth/api/authApi.js:4|—|auth/routes/auth.routes.js:37|
|POST|/auth/forgot-password|public flow|forgotPassword (body,email)|forgotPassword [message]|otp_tokens, users|pages/auth/api/authApi.js:32|—|auth/routes/auth.routes.js:38|
|POST|/auth/reset-password|public flow|resetPassword (body,email,otp,newPassword)|resetPassword [message]|otp_tokens, users|pages/auth/api/authApi.js:39|—|auth/routes/auth.routes.js:39|
|GET|/auth/me|signed in|path/query|getMe [user]|batch_members, batches, users|pages/profile/ProfilePage.jsx:87|—|auth/routes/auth.routes.js:40|
|PATCH|/auth/me|signed in|updateProfile (body,name,username,email,mobile,qualification,address,subject)|updateMe|batch_members, batches, users|pages/profile/ProfilePage.jsx:158|—|auth/routes/auth.routes.js:41|
|POST|/auth/change-password|signed in|changePassword (body,currentPassword,newPassword,confirmPassword)|changePassword [message]|users|pages/profile/ProfilePage.jsx:198|—|auth/routes/auth.routes.js:42|
|GET|/library/categories|approved|path/query|listLibraryCategories [allowedLevels, categories]|batch_members, batches, test_categories, users|pages/library/LibraryPage.jsx:132|—|library/routes/library.routes.js:29|
|GET|/library|approved|path/query|papers [allowedLevels, papers]|batch_members, batches, test_categories, test_papers, users|shared/api/sessions.api.js:31|—|library/routes/library.routes.js:30|
|POST|/library/bulk-action|admin, teacher|bulkLibraryAction payload action, durations, ids|bulkLibraryAction|test_papers|pages/library/LibraryPage.jsx:260|—|library/routes/library.routes.js:31|
|GET|/library/:id/details|admin, teacher|path/query|getPaperDetails [corrections, durations, paper]|question_corrections, test_categories, test_papers|features/sessions/ScheduleExamModal.jsx:49|—|library/routes/library.routes.js:32|
|PATCH|/library/:id|admin, teacher|updateDraftPaper payload category_id, level, name|updateDraftPaper [paper]|test_papers|UNVERIFIED|check consumers|library/routes/library.routes.js:33|
|PATCH|/library/:id/durations|admin, teacher|updatePaperDurations payload durations|updatePaperDurations [durations]|test_papers|pages/library/LibraryPage.jsx:359|—|library/routes/library.routes.js:34|
|POST|/library/:id/validate|admin, teacher|validatePaper payload|validatePaper [paper, validation]|test_papers|UNVERIFIED|check consumers|library/routes/library.routes.js:35|
|POST|/library/:id/publish|admin, teacher|publishPaper payload|publishPaper [paper, validation]|test_papers|pages/library/LibraryPage.jsx:302|—|library/routes/library.routes.js:36|
|POST|/library/:id/unpublish|admin, teacher|unpublishPaper payload|unpublishPaper [paper]|test_papers|pages/library/LibraryPage.jsx:312|—|library/routes/library.routes.js:37|
|POST|/library/:id/archive|admin, teacher|archivePaper payload|archivePaper [paper]|test_papers|pages/library/LibraryPage.jsx:322|—|library/routes/library.routes.js:38|
|GET|/library/:id/questions/:module|admin, teacher|path/query|getModuleQuestions|test_papers|UNVERIFIED|check consumers|library/routes/library.routes.js:39|
|PUT|/library/:id/questions/:module/:questionId|admin, teacher|updateModuleQuestion payload updatedAnswer, updatedQuestion|updateModuleQuestion [message, question]|test_papers|pages/library/LibraryPage.jsx:471|—|library/routes/library.routes.js:40|
|GET|/library/:id/bundle|approved|path/query|role-filtered bundle|batch_members, batches, exam_sessions, question_corrections, test_papers, users|services/loadTest.js:149|—|library/routes/library.routes.js:41|
|GET|/library/:id/bundle/:module|admin, teacher|path/query|getModuleBundle|test_papers|pages/library/LibraryPage.jsx:390|—|library/routes/library.routes.js:42|
|GET|/library/:id/assets/*|approved|path/query|media stream|batch_members, batches, exam_sessions, test_papers, users|services/loadTest.js:17|—|library/routes/library.routes.js:43|
|PUT|/library/:id/sections/:module|admin, teacher|updateModuleSection payload action, sectionData, sectionIndex|updateModuleSection [data, message]|test_papers|pages/library/LibraryPage.jsx:441|—|library/routes/library.routes.js:44|
|PUT|/library/:id/corrections/:module/:questionId|admin, teacher|upsertCorrection payload correction|upsertCorrection [correction]|question_corrections|UNVERIFIED|check consumers|library/routes/library.routes.js:45|
|DELETE|/library/:id/corrections/:module/:questionId|admin, teacher|path/query|deleteCorrection [message]|question_corrections|UNVERIFIED|check consumers|library/routes/library.routes.js:46|
|GET|/notifications|approved|path/query|list [notifications, sent, unreadCount]|notification_reads, notifications, users|components/common/PortalNavbarActions.jsx:26|—|notifications/routes/notifications.routes.js:11|
|POST|/notifications|admin, teacher|createNotification (body,title,message,targetRole,severity,category,requiresConfirmation)|create [notification]|notifications|components/common/PortalNavbarActions.jsx:26|—|notifications/routes/notifications.routes.js:12|
|POST|/notifications/read-all|approved|markAllRead payload|markAllRead [ok]|notification_reads, notifications|components/common/PortalNavbarActions.jsx:71|—|notifications/routes/notifications.routes.js:13|
|POST|/notifications/dismiss-all|approved|dismissAll payload|dismissAll [ok]|notification_reads, notifications|pages/notifications/NotificationsPage.jsx:206|—|notifications/routes/notifications.routes.js:14|
|POST|/notifications/:id/read|approved|notificationIdParam (params,id)|markOneRead [ok]|notification_reads, notifications|components/common/PortalNavbarActions.jsx:57|—|notifications/routes/notifications.routes.js:15|
|POST|/notifications/:id/dismiss|approved|notificationIdParam (params,id)|dismissOne [ok]|notification_reads, notifications|pages/notifications/NotificationsPage.jsx:374|—|notifications/routes/notifications.routes.js:16|
|POST|/notifications/:id/confirm|approved|notificationIdParam (params,id)|confirmOne [ok]|notification_reads, notifications|pages/notifications/NotificationsPage.jsx:351|—|notifications/routes/notifications.routes.js:17|
|DELETE|/notifications/:id|admin, teacher|notificationIdParam (params,id)|remove [ok]|notifications|pages/notifications/NotificationsPage.jsx:410|—|notifications/routes/notifications.routes.js:18|
|GET|/sessions/batches|admin, teacher|listBatchesQuery (search)|batches + summary/page when admin|batch_courses, batch_members, batches, branches, exam_sessions|shared/api/sessions.api.js:4|validation mismatch|sessions/routes/sessions.routes.js:18|
|GET|/sessions/batches/:batchId|admin, teacher|batchIdParam, listSessionsQuery (batchId, status,search)|sessions [batch, counts, sessions]|batch_courses, batch_members, batches, branches, exam_sessions, test_papers, users|shared/api/sessions.api.js:10|validation mismatch|sessions/routes/sessions.routes.js:25|
|POST|/sessions|admin, teacher|createSession (batchId,paperId,title,startTime,durationMinutes,moduleDurations)|createSession [session]|batch_courses, batch_members, batches, branches, exam_sessions, test_papers|shared/api/sessions.api.js:19|validation mismatch|sessions/routes/sessions.routes.js:33|
|PATCH|/sessions/:sessionId/cancel|admin, teacher|sessionIdParam (sessionId)|cancelSession [session]|batch_members, exam_sessions|shared/api/sessions.api.js:23|validation mismatch|sessions/routes/sessions.routes.js:40|
|GET|/sessions/:sessionId/participants|admin, teacher|sessionIdParam (sessionId)|participants [participants, session]|attempts, batch_members, batches, exam_sessions, test_papers, users|shared/api/sessions.api.js:35|validation mismatch|sessions/routes/sessions.routes.js:47|
|GET|/sessions/:sessionId/participants/:studentId/result|admin, teacher|sessionStudentParam (sessionId,studentId)|getParticipantResult [result, session]|attempts, batch_members, batches, exam_sessions, test_papers, users|shared/api/sessions.api.js:39|validation mismatch|sessions/routes/sessions.routes.js:54|
|GET|/sessions/student/assigned|student|path/query|sessions [sessions]|attempts, batch_members, batches, exam_sessions, test_papers|shared/api/sessions.api.js:27|—|sessions/routes/sessions.routes.js:61|
|GET|/student/courses|S|path/query|listStudentCourses [courses]|batch_members, batches, exam_sessions, test_papers, users|UNVERIFIED|check consumers|student/routes/student.routes.js:9|
|GET|/teacher/batches|T|path/query|listTeacherBatches [batches]|batch_members, batches|pages/batches/TeacherBatchesPage.jsx:24|—|teacher/routes/teacher.routes.js:11|
|GET|/teacher/students|T|listTeacherStudents (query,batchId)|listTeacherStudents [students]|batch_members, batches, users|components/PerformanceBrowse.jsx:68|—|teacher/routes/teacher.routes.js:12|
|GET|/health|public|none|health|DB probe|ops|review details|backend/src/app.js:27–41|
|GET|/api/health|public|none|health|DB probe|ops|review details|backend/src/app.js:27–41|

|Domain|SQL table evidence, first static reference per table|
|---|---|
|attempts|attempt_papers attempts/repositories/attempts.repository.js:4 · attempt_revisions attempts/repositories/attempts.repository.js:740 · attempts attempts/repositories/attempts.repository.js:15 · batch_members attempts/repositories/attempts.repository.js:30 · batches attempts/repositories/attempts.repository.js:117 · exam_sessions attempts/repositories/attempts.repository.js:30 · question_corrections attempts/repositories/attempts.repository.js:24 · test_papers attempts/repositories/attempts.repository.js:115 · users attempts/repositories/attempts.repository.js:13|
|auth|batch_members auth/repositories/auth.repository.js:51 · batches auth/repositories/auth.repository.js:60 · otp_tokens auth/repositories/auth.repository.js:154 · users auth/repositories/auth.repository.js:9|
|batches|batch_audit_logs batches/repositories/batches.repository.js:188 · batch_courses batches/repositories/batches.repository.js:19 · batch_member_courses batches/repositories/batches.repository.js:165 · batch_members batches/repositories/batches.repository.js:78 · batch_schedules batches/repositories/batches.repository.js:154 · batches batches/repositories/batches.repository.js:21 · branches batches/repositories/batches.repository.js:6 · teacher_branches batches/repositories/batches.repository.js:220 · test_categories batches/repositories/batches.repository.js:17 · users batches/repositories/batches.repository.js:93|
|categories|test_categories categories/controllers/categories.controller.js:15 · test_papers categories/controllers/categories.controller.js:16|
|library|batch_members library/repositories/library.repository.js:15 · batches library/repositories/library.repository.js:14 · exam_sessions library/repositories/library.repository.js:129 · question_corrections library/controllers/library.controller.js:310 · test_categories library/repositories/library.repository.js:38 · test_papers library/controllers/library.controller.js:45 · users library/repositories/library.repository.js:5|
|notifications|notification_reads notifications/repositories/notifications.repository.js:22 · notifications notifications/repositories/notifications.repository.js:20 · users notifications/repositories/notifications.repository.js:21|
|sessions|attempts sessions/repositories/sessions.repository.js:284 · batch_courses sessions/repositories/sessions.repository.js:34 · batch_members sessions/repositories/sessions.repository.js:10 · batches sessions/repositories/sessions.repository.js:67 · branches sessions/repositories/sessions.repository.js:68 · exam_sessions sessions/repositories/sessions.repository.js:42 · test_papers sessions/repositories/sessions.repository.js:141 · users sessions/repositories/sessions.repository.js:196|
|student|batch_members student/repositories/student.repository.js:17 · batches student/repositories/student.repository.js:43 · exam_sessions student/repositories/student.repository.js:28 · test_papers student/repositories/student.repository.js:22 · users student/repositories/student.repository.js:48|
|teacher|batch_members teacher/repositories/teacher.repository.js:14 · batches teacher/repositories/teacher.repository.js:13 · users teacher/repositories/teacher.repository.js:50|
|users|batch_members users/controllers/users.controller.js:26 · batches users/controllers/users.controller.js:55 · branches users/controllers/users.controller.js:53 · notifications users/controllers/users.controller.js:555 · teacher_branches users/controllers/users.controller.js:43 · users users/controllers/users.controller.js:52|

## BFF-IELTS-CBT-1 · 98 registrations

|Method|Path|Role floor|Request or schema|Response / operation|Tables or domain below|Caller candidate|Concern|Route evidence|
|---|---|---|---|---|---|---|---|---|
|GET|/institute/results|signed in, scope UNVERIFIED|path/query|getResults|analytics|components/companion/companionApi.js:20|verify scope|analytics/routes/analytics.routes.js:20|
|GET|/institute/analytics|signed in, scope UNVERIFIED|path/query|getAnalytics|analytics|UNVERIFIED|check consumers|analytics/routes/analytics.routes.js:21|
|GET|/institute/practice-students|signed in, scope UNVERIFIED|path/query|getPracticeStudents|analytics|pages/practice-history/api/historyApi.js:16|verify scope|analytics/routes/analytics.routes.js:22|
|GET|/institute/practice-summary|signed in, scope UNVERIFIED|path/query|getPracticeSummary|analytics|components/companion/companionApi.js:8|verify scope|analytics/routes/analytics.routes.js:23|
|GET|/institute/exam-trend|signed in, scope UNVERIFIED|path/query|getExamTrend|analytics|UNVERIFIED|check consumers|analytics/routes/analytics.routes.js:24|
|GET|/institute/exam-batches|signed in, scope UNVERIFIED|path/query|getExamBatches|analytics|pages/exam-results/api/examResultsApi.js:3|verify scope|analytics/routes/analytics.routes.js:25|
|GET|/institute/exam-sessions|signed in, scope UNVERIFIED|path/query|getExamSessions|analytics|pages/exam-results/api/examResultsApi.js:4|verify scope|analytics/routes/analytics.routes.js:26|
|GET|/institute/exam-sessions/:id/results|signed in, scope UNVERIFIED|path/query|getExamSessionResults|analytics|pages/exam-results/api/examResultsApi.js:7|verify scope|analytics/routes/analytics.routes.js:27|
|GET|/appearance|no route gate|path/query|get|appearance|shared/themes/appTheme.js:54|verify scope|appearance/routes/appearance.routes.js:14|
|PUT|/appearance|admin|update payload|update|appearance|shared/themes/appTheme.js:62|verify scope|appearance/routes/appearance.routes.js:15|
|POST|/attempts|signed in, scope UNVERIFIED|start payload|start|attempts|pages/practice/api/practiceApi.js:6|verify scope|attempts/routes/attempts.routes.js:32|
|GET|/attempts|signed in, scope UNVERIFIED|path/query|list|attempts|components/companion/companionApi.js:7|verify scope|attempts/routes/attempts.routes.js:35|
|GET|/attempts/:id|signed in, scope UNVERIFIED|path/query|get|attempts|pages/exam/api/attemptsApi.js:3|verify scope|attempts/routes/attempts.routes.js:36|
|GET|/attempts/:id/results|signed in, scope UNVERIFIED|path/query|results|attempts|pages/practice-history/api/historyApi.js:11|verify scope|attempts/routes/attempts.routes.js:37|
|PUT|/attempts/:id/answers|signed in, scope UNVERIFIED|save payload|save|attempts|shared/api/syncQueue.js:180|verify scope|attempts/routes/attempts.routes.js:38|
|POST|/attempts/:id/submit|signed in, scope UNVERIFIED|submit payload|submit|attempts|UNVERIFIED|check consumers|attempts/routes/attempts.routes.js:39|
|POST|/attempts/:id/advance|signed in, scope UNVERIFIED|advance payload|advance|attempts|UNVERIFIED|check consumers|attempts/routes/attempts.routes.js:40|
|POST|/attempts/:id/begin|signed in, scope UNVERIFIED|begin payload|begin|attempts|UNVERIFIED|check consumers|attempts/routes/attempts.routes.js:41|
|POST|/attempts/:id/reset|signed in, scope UNVERIFIED|reset payload|reset|attempts|hooks/useDashboardState.js:190|verify scope|attempts/routes/attempts.routes.js:42|
|DELETE|/attempts/:id|signed in, scope UNVERIFIED|path/query|discard|attempts|pages/exam/api/attemptsApi.js:3|verify scope|attempts/routes/attempts.routes.js:43|
|GET|/attempts/:id/bundle|signed in, scope UNVERIFIED|path/query|bundle|attempts|services/loadTest.js:35|verify scope|attempts/routes/attempts.routes.js:44|
|GET|/attempts/:id/assets/*|signed in, scope UNVERIFIED|path/query|media stream|attempts|UNVERIFIED|check consumers|attempts/routes/attempts.routes.js:45|
|GET|/attempts/:id/review|signed in, scope UNVERIFIED|path/query|review|attempts|pages/practice-review/api/reviewApi.js:3|verify scope|attempts/routes/attempts.routes.js:46|
|GET|/attempts/:id/review/assets/*|signed in, scope UNVERIFIED|path/query|media stream|attempts|UNVERIFIED|check consumers|attempts/routes/attempts.routes.js:47|
|GET|/attempts/:id/review/answers/:module/:question|signed in, scope UNVERIFIED|path/query|reveal|attempts|UNVERIFIED|check consumers|attempts/routes/attempts.routes.js:48|
|PUT|/attempts/:id/review/draft|signed in, scope UNVERIFIED|saveReview payload|saveReview|attempts|UNVERIFIED|check consumers|attempts/routes/attempts.routes.js:49|
|POST|/attempts/:id/review/submit|signed in, scope UNVERIFIED|submitReview payload|submitReview|attempts|UNVERIFIED|check consumers|attempts/routes/attempts.routes.js:50|
|GET|/auth/csrf|public flow|path/query|provideCsrfToken|auth|UNVERIFIED|check consumers|auth/routes/auth.routes.js:62|
|POST|/auth/register|public flow|register payload|register|auth|UNVERIFIED|check consumers|auth/routes/auth.routes.js:64|
|POST|/auth/resend-verification|public flow|resendVerification payload|resendVerification|auth|UNVERIFIED|check consumers|auth/routes/auth.routes.js:67|
|POST|/auth/verify-email|public flow|verifyEmail payload|verifyEmail|auth|UNVERIFIED|check consumers|auth/routes/auth.routes.js:69|
|POST|/auth/login|public flow|login payload|login|auth|services/api.js:11|verify scope|auth/routes/auth.routes.js:71|
|POST|/auth/verify-2fa|public flow|verify2fa payload|verify2fa|auth|UNVERIFIED|check consumers|auth/routes/auth.routes.js:73|
|POST|/auth/resend-2fa|public flow|resend2fa payload|resend2fa|auth|UNVERIFIED|check consumers|auth/routes/auth.routes.js:75|
|POST|/auth/forgot-password|public flow|forgotPassword payload|forgotPassword|auth|pages/profile/ProfileDialogs.jsx:101|verify scope|auth/routes/auth.routes.js:77|
|POST|/auth/reset-password|public flow|resetPassword payload|resetPassword|auth|pages/profile/ProfileDialogs.jsx:79|verify scope|auth/routes/auth.routes.js:79|
|POST|/auth/logout|public flow|logout payload|logout|auth|UNVERIFIED|check consumers|auth/routes/auth.routes.js:81|
|GET|/auth/me|signed in|path/query|me|auth|UNVERIFIED|check consumers|auth/routes/auth.routes.js:82|
|GET|/auth/profile|signed in|path/query|getProfile|auth|pages/profile/ProfileDialogs.jsx:20|verify scope|auth/routes/auth.routes.js:83|
|PATCH|/auth/profile|signed in|updateProfile payload|updateProfile|auth|pages/profile/ProfileDialogs.jsx:20|verify scope|auth/routes/auth.routes.js:84|
|GET|/institute/batches|signed in, scope UNVERIFIED|path/query|list|batches|pages/batches/api/batchesApi.js:3|verify scope|batches/routes/batches.routes.js:20|
|GET|/institute/batches/:id|signed in, scope UNVERIFIED|path/query|get|batches|UNVERIFIED|check consumers|batches/routes/batches.routes.js:21|
|POST|/institute/batches|signed in, scope UNVERIFIED|201 payload|201|batches|pages/batches/api/batchesApi.js:3|verify scope|batches/routes/batches.routes.js:22|
|PATCH|/institute/batches/:id|signed in, scope UNVERIFIED|update payload|update|batches|UNVERIFIED|check consumers|batches/routes/batches.routes.js:23|
|GET|/institute/batches/:id/teachers|signed in, scope UNVERIFIED|path/query|teachers|batches|pages/batches/api/batchesApi.js:17|verify scope|batches/routes/batches.routes.js:24|
|GET|/livez|no route gate|path/query|live|health|UNVERIFIED|check consumers|health/routes/health.routes.js:5|
|GET|/readyz|no route gate|path/query|ready|health|UNVERIFIED|check consumers|health/routes/health.routes.js:6|
|GET|/health|no route gate|path/query|health|health|UNVERIFIED|check consumers|health/routes/health.routes.js:7|
|GET|/metrics|no route gate|path/query|metrics|health|UNVERIFIED|check consumers|health/routes/health.routes.js:8|
|POST|/admin/upload-test|admin, teacher|file upload|inline|library|pages/library/api/libraryApi.js:31|verify scope|library/routes/admin.routes.js:96|
|GET|/admin/tests|A|path/query|list|library|UNVERIFIED|check consumers|library/routes/admin.routes.js:112|
|PUT|/admin/test/:id|A|update payload|update|library|UNVERIFIED|check consumers|library/routes/admin.routes.js:113|
|DELETE|/admin/test/:id|A|path/query|archive|library|UNVERIFIED|check consumers|library/routes/admin.routes.js:114|
|GET|/library|signed in, scope UNVERIFIED|path/query|list|library|pages/library/api/libraryApi.js:3|verify scope|library/routes/library.routes.js:23|
|GET|/library/:id/details|signed in, scope UNVERIFIED|path/query|details|library|UNVERIFIED|check consumers|library/routes/library.routes.js:27|
|GET|/library/:id/bundle|signed in, scope UNVERIFIED|path/query|bundle|library|services/loadTest.js:30|verify scope|library/routes/library.routes.js:29|
|GET|/library/:id/assets/*|signed in, scope UNVERIFIED|path/query|media stream|library|UNVERIFIED|check consumers|library/routes/library.routes.js:31|
|POST|/library/:id/validate|signed in, scope UNVERIFIED|validate payload|validate|library|UNVERIFIED|check consumers|library/routes/library.routes.js:33|
|PATCH|/library/:id|signed in, scope UNVERIFIED|update payload|update|library|pages/library/api/libraryApi.js:4|verify scope|library/routes/library.routes.js:35|
|POST|/library/:id/publish|signed in, scope UNVERIFIED|publish payload|publish|library|UNVERIFIED|check consumers|library/routes/library.routes.js:37|
|POST|/library/:id/unpublish|signed in, scope UNVERIFIED|unpublish payload|unpublish|library|UNVERIFIED|check consumers|library/routes/library.routes.js:39|
|POST|/library/:id/republish|signed in, scope UNVERIFIED|republish payload|republish|library|UNVERIFIED|check consumers|library/routes/library.routes.js:45|
|POST|/library/:id/archive|signed in, scope UNVERIFIED|archive payload|archive|library|UNVERIFIED|check consumers|library/routes/library.routes.js:47|
|POST|/library/:id/unarchive|signed in, scope UNVERIFIED|unarchive payload|unarchive|library|UNVERIFIED|check consumers|library/routes/library.routes.js:49|
|GET|/library/:id/corrections|signed in, scope UNVERIFIED|path/query|corrections|library|UNVERIFIED|check consumers|library/routes/library.routes.js:54|
|GET|/library/:id/questions|signed in, scope UNVERIFIED|path/query|questions|library|UNVERIFIED|check consumers|library/routes/library.routes.js:56|
|PUT|/library/:id/corrections/:module/:questionId|signed in, scope UNVERIFIED|saveCorrection payload|saveCorrection|library|UNVERIFIED|check consumers|library/routes/library.routes.js:58|
|DELETE|/library/:id/corrections/:module/:questionId|signed in, scope UNVERIFIED|path/query|deleteCorrection|library|UNVERIFIED|check consumers|library/routes/library.routes.js:60|
|GET|/notifications/stream|signed in, scope UNVERIFIED|path/query|event stream|notifications|UNVERIFIED|check consumers|notifications/routes/notifications.routes.js:10|
|GET|/notifications|signed in, scope UNVERIFIED|path/query|list|notifications|pages/notifications/api/notificationsApi.js:10|verify scope|notifications/routes/notifications.routes.js:12|
|GET|/notifications/sent|signed in, scope UNVERIFIED|path/query|sent|notifications|pages/notifications/api/notificationsApi.js:13|verify scope|notifications/routes/notifications.routes.js:13|
|POST|/notifications/preview|signed in, scope UNVERIFIED|preview payload|preview|notifications|components/BroadcastModal.jsx:74|verify scope|notifications/routes/notifications.routes.js:14|
|POST|/notifications/broadcast|signed in, scope UNVERIFIED|broadcast payload|broadcast|notifications|components/BroadcastModal.jsx:69|verify scope|notifications/routes/notifications.routes.js:15|
|POST|/notifications/read|signed in, scope UNVERIFIED|read payload|read|notifications|pages/notifications/api/notificationsApi.js:16|verify scope|notifications/routes/notifications.routes.js:16|
|POST|/notifications/clear|signed in, scope UNVERIFIED|clear payload|clear|notifications|pages/notifications/api/notificationsApi.js:20|verify scope|notifications/routes/notifications.routes.js:17|
|POST|/notifications/ack/:id|signed in, scope UNVERIFIED|acknowledge payload|acknowledge|notifications|pages/notifications/api/notificationsApi.js:26|verify scope|notifications/routes/notifications.routes.js:18|
|POST|/results|signed in, scope UNVERIFIED|inline payload|410 retired|results|UNVERIFIED|retired, no write|results/legacy/testResults.routes.js:15|
|GET|/results/me|signed in, scope UNVERIFIED|path/query|1|results|UNVERIFIED|check consumers|results/legacy/testResults.routes.js:23|
|GET|/results/all|A|path/query|1|results|UNVERIFIED|check consumers|results/legacy/testResults.routes.js:60|
|PATCH|/institute/results/:id/:operation|signed in, scope UNVERIFIED|operateResult payload|operateResult|results|UNVERIFIED|check consumers|results/routes/marking.routes.js:2|
|POST|/institute/attempts/:id/speaking|signed in, scope UNVERIFIED|upsertSpeakingMark payload|upsertSpeakingMark|results|pages/results/api/markingApi.js:8|verify scope|results/routes/marking.routes.js:3|
|GET|/sessions|signed in, scope UNVERIFIED|path/query|listSessions|sessions|pages/sessions/api/sessionsApi.js:3|verify scope|sessions/routes/sessions.routes.js:17|
|GET|/sessions/batches|signed in, scope UNVERIFIED|path/query|listBatches|sessions|pages/sessions/api/sessionsApi.js:4|verify scope|sessions/routes/sessions.routes.js:18|
|POST|/sessions|signed in, scope UNVERIFIED|createSession payload|createSession|sessions|pages/sessions/api/sessionsApi.js:3|verify scope|sessions/routes/sessions.routes.js:19|
|GET|/sessions/:id|signed in, scope UNVERIFIED|path/query|getSession|sessions|pages/sessions/api/sessionsApi.js:20|verify scope|sessions/routes/sessions.routes.js:20|
|GET|/sessions/:id/participants|signed in, scope UNVERIFIED|path/query|getParticipants|sessions|pages/sessions/api/sessionsApi.js:7|verify scope|sessions/routes/sessions.routes.js:21|
|PATCH|/sessions/:id|signed in, scope UNVERIFIED|rescheduleSession payload|rescheduleSession|sessions|pages/sessions/api/sessionsApi.js:20|verify scope|sessions/routes/sessions.routes.js:22|
|POST|/sessions/:id/cancel|signed in, scope UNVERIFIED|cancelSession payload|cancelSession|sessions|UNVERIFIED|check consumers|sessions/routes/sessions.routes.js:23|
|DELETE|/sessions/:id|signed in, scope UNVERIFIED|path/query|deleteSession|sessions|pages/sessions/api/sessionsApi.js:20|verify scope|sessions/routes/sessions.routes.js:24|
|GET|/sessions/:id/bundle|signed in, scope UNVERIFIED|path/query|getBundle|sessions|UNVERIFIED|check consumers|sessions/routes/sessions.routes.js:25|
|GET|/sessions/:id/assets/*|signed in, scope UNVERIFIED|path/query|media stream|sessions|UNVERIFIED|check consumers|sessions/routes/sessions.routes.js:26|
|GET|/institute/users|signed in, scope UNVERIFIED|path/query|list|users|pages/analysis/api/analysisApi.js:8|verify scope|users/routes/users.routes.js:43|
|GET|/institute/users/:id|signed in, scope UNVERIFIED|path/query|get|users|pages/users/api/usersApi.js:19|verify scope|users/routes/users.routes.js:44|
|GET|/institute/users/:id/enrollments|signed in, scope UNVERIFIED|path/query|enrollments|users|UNVERIFIED|check consumers|users/routes/users.routes.js:45|
|POST|/institute/users|signed in, scope UNVERIFIED|201 payload|201|users|pages/analysis/api/analysisApi.js:8|verify scope|users/routes/users.routes.js:46|
|PATCH|/institute/users/:id|signed in, scope UNVERIFIED|update payload|update|users|pages/users/api/usersApi.js:23|verify scope|users/routes/users.routes.js:47|
|DELETE|/institute/users/:id|signed in, scope UNVERIFIED|path/query|remove|users|pages/users/api/usersApi.js:19|verify scope|users/routes/users.routes.js:53|
|PUT|/institute/users/:id/enrollment|signed in, scope UNVERIFIED|transferEnrollment payload|transferEnrollment|users|UNVERIFIED|check consumers|users/routes/users.routes.js:54|

|Domain|SQL table evidence, first static reference per table|
|---|---|
|analytics|attempt_batches analytics/repositories/analytics.repo.js:9 · batches analytics/repositories/analytics.repo.js:99 · exam_attempts analytics/repositories/analytics.repo.js:9 · exam_session_participants analytics/repositories/analytics.repo.js:34 · exam_sessions analytics/repositories/analytics.repo.js:34 · results analytics/repositories/analytics.repo.js:14 · student_enrollments analytics/repositories/analytics.repo.js:3 · teacher_batch_assignments analytics/repositories/analytics.repo.js:3 · test_papers analytics/repositories/analytics.repo.js:19 · users analytics/repositories/analytics.repo.js:3|
|appearance|app_appearance appearance/repositories/appearance.repo.js:1|
|attempts|attempt_answers attempts/repositories/attempts.repo.js:10 · attempt_batches attempts/repositories/attempts.repo.js:4 · attempt_resets attempts/repositories/attempts.repo.js:151 · batches attempts/repositories/attempts.repo.js:95 · exam_attempts attempts/repositories/attempts.repo.js:21 · exam_session_participants attempts/repositories/attempts.repo.js:94 · exam_sessions attempts/repositories/attempts.repo.js:5 · practice_revisions attempts/repositories/practiceRevisions.repo.js:3 · results attempts/repositories/attempts.repo.js:21 · student_enrollments attempts/repositories/attempts.repo.js:2 · teacher_batch_assignments attempts/repositories/attempts.repo.js:2 · users attempts/repositories/attempts.repo.js:3|
|auth|auth_challenges auth/repositories/auth.repo.js:8 · batches auth/repositories/auth.repo.js:43 · student_enrollments auth/repositories/auth.repo.js:43 · teacher_batch_assignments auth/services/profile.js:15 · users auth/repositories/auth.repo.js:4|
|batches|batches batches/repositories/batches.repo.js:10 · student_enrollments batches/repositories/batches.repo.js:3 · teacher_batch_assignments batches/repositories/batches.repo.js:2 · users batches/repositories/batches.repo.js:27|
|library|audit_logs library/repositories/library.repo.js:24 · batches library/repositories/library.repo.js:174 · exam_attempts library/repositories/library.repo.js:37 · exam_sessions library/repositories/library.repo.js:43 · question_corrections library/repositories/library.repo.js:88 · test_papers library/repositories/library.repo.js:4 · users library/repositories/library.repo.js:19|
|notifications|batches notifications/repositories/notifications.repo.js:4 · broadcast_receipts notifications/repositories/notifications.repo.js:12 · broadcast_recipients notifications/repositories/notifications.repo.js:11 · broadcasts notifications/repositories/notifications.repo.js:11 · student_enrollments notifications/repositories/notifications.repo.js:4 · teacher_batch_assignments notifications/repositories/notifications.repo.js:8 · users notifications/controllers/notifications.js:30|
|results|attempt_answers results/repositories/results.repo.js:2 · attempt_batches results/repositories/results.repo.js:13 · exam_attempts results/repositories/results.repo.js:15 · results results/repositories/results.repo.js:19 · test_results results/legacy/testResults.routes.js:31 · users results/legacy/testResults.routes.js:72|
|sessions|attempt_answers sessions/repositories/sessions.repo.js:92 · attempt_batches sessions/repositories/sessions.repo.js:89 · attempt_resets sessions/repositories/sessions.repo.js:83 · batches sessions/repositories/sessions.repo.js:6 · exam_attempts sessions/repositories/sessions.repo.js:62 · exam_session_participants sessions/repositories/sessions.repo.js:10 · exam_sessions sessions/repositories/sessions.repo.js:20 · results sessions/repositories/sessions.repo.js:86 · student_enrollments sessions/repositories/sessions.repo.js:11 · teacher_batch_assignments sessions/repositories/sessions.repo.js:4 · test_papers sessions/repositories/sessions.repo.js:28 · users sessions/repositories/sessions.repo.js:32|
|users|attempt_answers users/repositories/users.repo.js:123 · attempt_batches users/repositories/users.repo.js:117 · attempt_resets users/repositories/users.repo.js:105 · audit_logs users/repositories/users.repo.js:194 · auth_challenges users/repositories/users.repo.js:152 · batches users/repositories/users.repo.js:32 · exam_attempts users/repositories/users.repo.js:28 · exam_session_participants users/repositories/users.repo.js:140 · exam_sessions users/repositories/users.repo.js:161 · results users/repositories/users.repo.js:111 · student_enrollments users/repositories/users.repo.js:2 · teacher_batch_assignments users/repositories/users.repo.js:4 · test_papers users/repositories/users.repo.js:179 · test_results users/repositories/users.repo.js:143 · users users/repositories/users.repo.js:20|


## Integration notes

* G validation names refer to backend/src/features/{domain}/schemas/{domain}.schema.js. Fields are extracted Zod names including nested entries. Auth signupSchema:6 wraps body correctly. Contrast attempts.schema.js:3–70 and sessions.schema.js:3–30 with middleware/validate.js:3. G GET /attempts/history supports batchId, studentId, mode, month, search. Analysis and trend accept month, batchId, studentId. Confirm defaults after validation repair.
* G write payloads for library editing live in library/controllers/library.controller.js:364 onward (action, sectionIndex, sectionData). Validate before publication. No dedicated intermediate draft save, section begin or logout registration in G. Confirm requirements before porting. library draft PATCH, validation POST, questions GET, corrections PUT/DELETE and student courses GET lack a literal caller match. Check dynamic helpers and external consumers before retirement.
* I backend/src/core/http/institute.js:1 wires user and batch routers. analytics/routes/analytics.routes.js:15–28 also registers marking under institute. results/index.js:1 exposes legacy results. Legacy POST returns 410. Preserve no duplicate write path. I backend/openapi.yaml:1 supplements this scan. Route constants, string concatenation and guards inside controllers require runtime contract tests. UI path hits don't prove invocation.
* Public health and auth bootstrap are expected. Verify operational access to I metrics and G health details. Prefix aliases are duplicate exposure of the same handlers. No proof of anonymous protected data access. G /tests blocked by backend/src/app.js:43. Apply equivalent controls in deployment.
* External calls are server initiated. G backend/src/core/integrations/emailService.js:90–104 uses Nodemailer SMTP sendMail for verification/reset (recipient and message → delivery receipt or failure, auth uses otp_tokens). I backend/src/features/auth/email/createMailTransport.js:1–30 selects SMTP/provider service or AWS SESv2 SendEmailCommand (identity and message → mail response, auth_challenges). No live dispatch. Third-party delivery, CDN assets and provider settings UNVERIFIED.

## German flows

These summarize the registrations above, 02 integrity checks and 04 import. Seeding diagram describes current behavior.

### Login

~~~mermaid
sequenceDiagram
 participant U as Browser
 participant A as Auth API
 participant D as PostgreSQL
 U->>A: POST /auth/login
 A->>D: Look up identity
 alt Approved teacher or admin
 A-->>U: Verification challenge
 U->>A: POST /auth/verify-otp
 end
 A-->>U: Account and token or rejection
 U->>A: Bearer request
 A->>D: Reload user and check approval and role
 A-->>U: Scoped response or denial
~~~

### Seed

~~~mermaid
flowchart LR
 A[frontend/tests/index.json] --> B[Copy package to TESTS_ROOT]
 B --> C[Infer category and level]
 C --> D[Validate and hash]
 D --> E[Upsert test_papers]
 E --> F[New records published]
~~~

### Load and render

~~~mermaid
flowchart TD
 A[Library or assignment] --> B[POST attempts/start]
 B --> C{Admitted?}
 C -->|No| D[Error]
 C -->|Yes| E[Read or freeze paper with corrections]
 E --> F[GET attempt paper]
 F --> G[Project student fields]
 G --> H{Module}
 H -->|Writing| I[WritingExam task selector]
 H -->|Objective| J[QuestionBlock registry by type]
~~~

### Submit and score

~~~mermaid
flowchart LR
 A[Module and responses] --> B[Lock attempt]
 B --> C[Check owner and order]
 C --> D[Grade against frozen key]
 D --> E[Save receipt]
 E --> F{All submitted?}
 F -->|No| G[Next module]
 F -->|Yes| H[Pending review]
 H --> I[Staff grades]
~~~

### Results, analysis and history

~~~mermaid
flowchart TD
 A[Attempts and sessions] --> B[Scoped list and detail]
 A --> C[Analysis and exam trend]
 A --> D[Practice history]
 D --> E[Revision and release check]
 E --> F[Separate revision store]
 B --> G[Result UI]
 C --> G
~~~

### Batches

~~~mermaid
flowchart LR
 A[Admin] --> B[Admin batches API]
 B --> C[Branches, courses and schedules]
 B --> D[Members and assigned levels]
 D --> E[Teacher roster]
 E --> F[Sessions and participants]
 F --> G[Student assignments]
~~~

### User management

~~~mermaid
flowchart LR
 A[Signup and verification] --> B[User record]
 C[Admin upload] --> D[Parse and review]
 D --> B
 B --> E[Admin status or role change]
 E --> F[Fresh approval check]
 F --> G[Role portal]
~~~
