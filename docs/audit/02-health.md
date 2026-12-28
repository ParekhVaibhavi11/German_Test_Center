# 02 · German health

## Reproduction log

Temporary workspace copy, clean environment, Node 22.19.0, npm 10.9.3. No dotenv files or installed modules copied. No lockfile inspection or copy. This tests current resolution, not locked reproducibility. PostgreSQL 18 on a fresh private loopback cluster with generated credentials. Startup migrations ran only there. No seed scripts. Cluster stopped.

Command | Observed output
---|---
npm install --ignore-scripts --no-audit --no-fund --prefer-offline --fetch-retries=0 | Sandbox npm error code EACCES. Authorized retry added 289 packages in 34s. npm warned about deprecated multer@1.4.5-lts.2. Review upgrade separately.
npm run test:backend | 54 pass, 0 fail, 0 skipped, 7.04 s. Includes scheduled.integration.test.js:63–141, synthetic sessions, concurrent submissions, ownership, immutable keys, reveal locks and revisions.
npm run test:frontend | 25 pass, 0 fail, 0 skipped, 3.90 s. Explicit script files in frontend/package.json. docs/DEVELOPMENT_STATUS.md:7 reports 93. Expanded discovery reproduced 93 passes. See 07.
npm --workspace=frontend run lint | Exit 1. 'eslint' is not recognized as an internal or external command, operable program or batch file. See 01 dependencies. No source lint verdict.
npm run build:frontend | Exit 0. Vite built in 11.94s, wall 14.36s. “Some chunks are larger than 500 kB after minification.” See 07.
node src/start.js from backend | GET /api/health 200, anonymous GET /api/v1/admin/users 401. Local process terminated.

Harness corrections – first copy excluded QuestionBlock.jsx by an overbroad lock exclusion and omitted Unit 1 audio. Both restored from source in the copy. Initial pg_ctl returned “could not create restricted token: error code 87”. An intermediate retry used mismatched temporary credentials. Final run used a fresh cluster and matching credentials. These were harness failures.

## Security and integrity

* **P0** backend/src/core/middleware/validate.js:3–33 destructures one object. features/attempts/routes/attempts.routes.js:31–33,41,46–47,53–54,60–61,67 and features/sessions/routes/sessions.routes.js:21,28–29,36,43,50,57 use positional arguments. Python route scan found 18 calls. Temporary Node probe with empty body and gradeWritingSchema returned safeParse false, positional middleware passed, object form “Validation failed”. Other handler checks may still reject. Add negative tests before changing defaults.
* **P0** backend/src/features/attempts/services/attempts.service.js:26–52 checks session admission. Lines 70–114 check ownership, order and receipts and recompute scores from stored keys. No per-module deadline there. frontend/src/hooks/useCountdownTimer.js:3–28 uses local state and a pausable interval. Reload or throttling may change available time. Late submission behavior UNVERIFIED. No direct client score authority observed. Test clock drift, interrupted saves and duplicate receipts.
* backend/src/features/scoring/paper.js:7–45,54–99 filters candidate fields, allows example keys and freezes corrections. library/services/library.service.js:63–67 applies it for students. library/controllers/library.controller.js:346–361 restricts asset paths and checks access. backend/src/app.js:43 blocks raw tests. attempts.service.js:368–441 handles release and reveal. These controls reduce exposure. Unrestricted text fields, media and every deployed response remain UNVERIFIED. See 04 and 07.
* backend/src/core/middleware/authMiddleware.js:11–42 verifies JWT, reloads account and separates approval and roles. Catch-all 401 can mask DB faults. admin.routes.js:55 restricts admin. library.routes.js:30–45 allows teachers to change publications and keys. Confirm staff scope. frontend/src/shared/api/api.js:11–20 stores a script-readable bearer token. Review session revocation, XSS controls and browser cache clearing before changing storage.
* backend/src/core/integrations/emailService.js:90–92 logs OTP outside production. Remove sensitive logging even in development. core/config/env.js:7–38 validates settings and production conditions. backend/src/app.js:21–25,48,65 applies Helmet, configured CORS with credentials, 10 MB JSON limit, limiter and error middleware. core/middleware/errorHandler.js:23–40 suppresses production stack/details for server faults. Local dotenv files exist. Tracking, real credentials, proxy settings, deployed CORS, TLS, mail delivery and secret exposure UNVERIFIED.
* backend/src/start.js:8–15 probes storage and migrates before startup. server.js:6–15 can listen after a DB failure on direct dev entry. Confirm readiness independently and separate migration authority from runtime.

## Search and filter trace

F = frontend/src. Page names resolve beneath F/pages. B = backend/src/features. Repository names resolve under B/domain/repositories/domain.repository.js. Local means no query per keystroke, partial lowercased includes on previously returned rows unless noted. Immediate means no debounce identified. API paths omit the prefix. See 05 for methods, role gates and SQL evidence.

Surface and evidence | Request → predicate → result | Paging and risk
---|---|---
users/UsersPage.jsx:60,111–116,167–206 | GET admin/users → users.controller.js:32 also supports SQL search. UI filters local name, email, username + role/pending, level, status, batch then sorts | 250 ms, resets page. Test mutually exclusive status filters.
Same page:1297–1335 | GET admin/batches without paging → batches.schema.js:23–24 defaults page 1 limit 10 → batches.controller.js:27–30 → batches.service.js:22 → repository:29–67 → local picker | **P1** searches only returned page. Create 11+ fixtures and find last batch by name. Fetch via server search and preserve selected IDs.
batches/BatchesPage.jsx:27–75,139–157,267–282 | admin/batches → SQL:29–67 lower LIKE name/branch/timing + status, branch and level supported → rows, summary, count | 250 ms, 25 initially. Older responses can overwrite newer state at 66. Test slow network, reset and clear.
F/features/batches/components/BatchMembersTab.jsx:25–45 | admin/batches/:id → members → local role + level + term, candidates exclude current members | Immediate. Check assignment after filtering.
users/TeacherStudentsPage.jsx:24 and batches/TeacherBatchesPage.jsx:50–54 | teacher lists → local roster or batch name/level → scoped rows | Immediate. Verify isolation between teachers.
library/LibraryPage.jsx:67,127–177 | library + library/categories → local name/id + publication, level, category. Library SQL:71 search optional | 250 ms, page keyed to filters. Failure of either request rejects both.
admin/CategoriesPage.jsx:25,48,97–130 | category and paper lists → local name/level or name/id/level → chooser | 200 ms each. Check hidden selections on level change.
practice/PracticePage.jsx:38–87 and TestSelectionPage.jsx:8–43 | loaded papers → level/category + name/id/category, grouped. Alternate test selector derives kind from name/id | Immediate. Alternate route reachability UNVERIFIED.
sessions/ExamSessionsPage.jsx:84–92,117–143,250–262 | F/shared/api/sessions.api.js:3–16 → sessions/batches and /:id → SQL:17,155–156 batch name/level or title/paper ID + status → local branch/levels/status/sort | 250 ms, no page argument here. Missing branch becomes Nadiad. Test null branch and stale replies.
StudentSessions.jsx:33–66 | sessions/student/assigned → local title/batch/paper level → assigned list | Immediate. Check expired and upcoming.
exam-results/api/examResultsApi.js:25–65 and components/BatchesScreen.jsx:70, SessionsScreen.jsx:95, RosterScreen.jsx:90 | session lists/participants or own attempts → exam filter + local matches via utils/resultDisplay.js:17 unless server mode | Check both modes, blank titles and absent students. Server mode reachability UNVERIFIED.
WritingReviewPage.jsx:156–182 | attempts/review/queue → local batch + student name/email → marking queue | Immediate. Check empty and pending.
practice-history/components/PracticeModulePages.jsx:148–155,255 and PracticeHistoryView.jsx:33 | history → module groups → local paper/student name. attempts repository:445–450 has SQL search on name/email/paper | Immediate. Verify grouping across pages and revisions.
F/components/PerformanceBrowse.jsx:113 and PortalBrowse.jsx:32–48,110–153 | supplied performance/directory datasets → local term → paged cards | Reset on term change in PortalBrowse. Confirm scope and counts with analysis filters.
notifications/NotificationsPage.jsx:113–137,234–246 | inbox/sent → unread, warning/critical, pending confirmation tabs | Boolean filters. Check counts after acknowledgement.

Node lower-case substring probe returned true for ÄÖÜ vs äöü, false for Straße vs STRASSE and composed ä vs a + combining diaeresis. No universal transliteration policy established. SQL LIKE wildcards % and _ can differ from literal browser matching. Parameter binding at batches.repository.js:33–37 is distinct from wildcard handling. Database locale, every filter combination and end-to-end results UNVERIFIED. Repeat each row with partial and mixed case, umlauts, ß, ss, empty, whitespace, zero matches, last page, rapid changes and clear. Compare row IDs and totals with expected scope.

## Manual browser acceptance · UNVERIFIED

No connected browser session or Python Playwright. No real identities used. Use synthetic accounts and isolated storage. No supplied reproduction steps. Visual defects remain hypotheses.

- Admin – sign in, approve, import invalid and valid rows, find batch 11, assign courses, upload valid/invalid draft, preview, publish, archive, notify and sign out. Check cross-role denial.
- Teacher – verify own roster only, schedule and cancel, inspect participation, mark writing and speaking within limits, review results, analysis and practice history. Check second teacher isolation.
- Student – register, verify, await approval, sign in, select level, practice, play audio, use keyboard for ordering and crossword, reconnect, resume, submit in order, inspect locked review, revise then reveal. Check original score stays fixed.
- Each journey – 360/768/1440 px, 200% zoom, keyboard focus and return, screen-reader names, contrasts, tables, modal escape, loading, failed fetch, retry and empty states. portal.css:91 has an 860px breakpoint. PortalBrowse.jsx:41–48 labels search and clear. QuestionBlock.jsx:15 announces unsupported types. BatchesPage.jsx:56–75,267 and LibraryPage.jsx:127–142 have separate state handling. Verify accessible feedback and consistent retry.

### Additional trace evidence

F/pages/analysis/api/analysisApi.js:3–6 sends studentId to attempts/exam-trend. F/pages/practice-history/api/historyApi.js:3–7 requests studentId plus practice mode. F/shared/api/attempts.api.js:39–56 passes cleaned filters. B/attempts/schemas/attempts.schema.js:42–55 also declares month and batchId. Verify date boundaries and scope after fixing middleware. PracticePage.jsx:31–45 loads library and categories together. PortalBrowse and PerformanceBrowse search supplied rows. Individual views using runtime-only configuration remain UNVERIFIED.

The local smoke run used PostgreSQL 18, while docker-compose.yml:57 specifies PostgreSQL 15. Repeat against the deployment image before release.
