# Security & Testing — BFF German CBT

## Pre-Restructuring Baseline - 2026-12-28

Recorded before structural refactoring, matching `BFF-IELTS-CBT-1` tooling conventions:

- **Backend suite (`npm run test:backend`):** 54 passing tests across 12 files in `backend/tests/*.test.js` (`app.smoke.test.js`, `approval.routes.test.js`, `attempts.schema.test.js`, `auth.schema.test.js`, `batches.schema.test.js`, `library.routes.test.js`, `library.service.test.js`, `notifications.schema.test.js`, `paperValidation.test.js`, `scheduled.integration.test.js`, `serverScoring.test.js`, `sessions.schema.test.js`), plus `backend/tests/integration/*.test.js`. Note: `scheduled.integration.test.js` requires `MIGRATION_TEST_URL` for live PostgreSQL integration checks and skips otherwise.
- **Frontend suite (`npm run test:frontend`):** 93 passing tests across 10 files (`frontend/scripts/grading.test.mjs`, `examFlow.test.mjs`, `libraryPresentation.test.mjs`, `performancePresentation.test.mjs`, and 6 `frontend/src/components/companion/*.test.js` suites), plus `frontend/src/pages/exam/tests/*.test.js`.
- **Lint & Production Build:** Root `npm run lint` (`eslint backend frontend eslint.config.mjs`) and `npm --workspace=frontend run lint`, plus `npm run build:frontend` (`vite build`).
- **Verified Working Functionality:**
  - Auth & approval gating (`requireAuth`, `requireApproved`, `requireRole` across `/api` and `/api/v1`).
  - Admin, Teacher, and Student portals, test library catalog & uploads, batch management & course assignments, scheduled exam sessions, objective server-side scoring, manual Writing/Speaking grading, practice revisions & reveals, and role-scoped notifications.

## Module 5 · Verification

The PostgreSQL HTTP tests exercise fabricated scores and finality, out-of-order submissions, correction changes, attempt ownership, retries and practice reveal locks. A synthetic Chrome session verified retry and submission of only module and responses. Live accounts and full playback remain untested.

## Module 4 verification - 2026-12-28

Backend 47/47 on disposable PostgreSQL 18. Frontend 93/93 including all 14 grading
cases. Production build passed with a large-chunk warning. The test server logged a
WebSocket port collision. The validation CLI still exits unsuccessfully for 113
unresolved responses across 17 worksheets. The full blank-response probe counted
4,557 objective rows with zero missing prompts and zero marks. Both German trees
match for 652 indexed JSON documents and 13 restored images. No browser playback
or full visual comparison was performed for the updated paper set.

## Module 3 verification - 2026-12-28

Backend 44/44 with MIGRATION_TEST_URL set to a disposable PostgreSQL 18 server.
The scheduled integration test creates and drops its own unique database and skips
when the URL is absent. It exercises both API prefixes, denied admissions, revoked
membership, concurrent starts, identical final retries and conflicting answers.

Frontend exam flow 11/11. All application frontend suites combined 84/92 with the
same eight Unit 1 grading failures. Production build passed with a chunk size warning.
Headless Chrome with synthetic API data exercised Resume, a failed start, Retry,
grammar, an empty submission receipt, retry and results. Full paired IELTS screenshots,
live authenticated browser testing and staff preview verification remain open.

## Module 1 approval enforcement ? 2026-12-27

All portal route groups require authentication and current database status approved before role checks or feature handlers. This includes admin, teacher, student, library, notifications, sessions and attempts under both /api and /api/v1. requireAuth reloads the role and status on every request, so an existing token reflects subsequent approval changes.

Login and the auth account endpoints remain available for status inspection, profile maintenance, verification and password recovery. A token alone does not grant portal access. Role-specific staff login OTP remains unchanged.

Verification uses approval.routes.test.js with a mocked PostgreSQL pool and real HTTP requests, plus the complete backend suite. All 42 tests pass. Live database and browser journeys remain unverified. The approval error retains the existing message for frontend compatibility.


## Authentication & Authorization
- Passwords hashed with `bcryptjs`.
- Stateless JWT auth (`jsonwebtoken`) verified by `requireAuth` in `backend/src/core/middleware/authMiddleware.js`.
- Role-based access enforced server-side with `requireRole(...)` (`admin`, `teacher`, `student`).
- OTP tokens stored hashed (`otp_hash`) in `otp_tokens` with `expires_at` and single-use `used_at`.
- Rate limiting enforced via `backend/src/core/middleware/rateLimiter.js` (`apiLimiter` on `/api`, `authLimiter` on `/api/auth`).
- Express hardened with `helmet` and explicit CORS origin (`env.corsOrigin`, `credentials: true`).

## Exam Security (Current)
- Fullscreen lock enforcement in `ExamRunner.jsx`, `WritingExam.jsx`, and `ModuleTransitionPage.jsx` (`useFullscreenEnforcement.js`, `FullscreenLock.jsx`).
- Restricted audio playback controls (`RestrictedAudioPlayer.jsx`).

## Testing Strategy

Run `npm test` at the root. The shared runner discovers sorted .test.js and
.test.mjs files under backend features and tests, and frontend src and scripts.
Use `npm run test:backend` or `npm run test:frontend` for one workspace.
HTTP tests live in `backend/tests/integration/`, shared tests in `backend/tests/unit/`
and domain tests in `backend/src/features/<feature>/tests/`. Set MIGRATION_TEST_URL
only for a disposable PostgreSQL instance with database creation privileges.
Grading needs the private German-tests catalog. Run the isolated hook suite with
`node --test frontend/src/pages/exam/tests/examFlow.test.mjs`.

- **Test package validation:** `cd frontend && npm run validate-test` (runs `node scripts/validate-test.mjs`).
- `npm --prefix backend test` includes library service and HTTP tests for both API prefixes, with temporary packages and a mocked PostgreSQL pool. These tests check SQL predicates without executing them against PostgreSQL.

## Pending Security & Deployment Items
- Server deadlines and recovery across devices remain open.
- Audit logging for admin actions, batch assignments, and grading updates.
- Rate limiting on auth/OTP endpoints (implemented via `authLimiter` in `rateLimiter.js`).
- Production deployment checklist & backup strategy for PostgreSQL + `backend/data/tests/`.
