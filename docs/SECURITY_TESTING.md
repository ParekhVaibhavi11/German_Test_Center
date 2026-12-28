# Security & Testing — BFF German CBT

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
- Stateless JWT auth (`jsonwebtoken`) verified by `requireAuth` in `backend/src/middleware/authMiddleware.js`.
- Role-based access enforced server-side with `requireRole(...)` (`admin`, `teacher`, `student`).
- OTP tokens stored hashed (`otp_hash`) in `otp_tokens` with `expires_at` and single-use `used_at`.
- Express hardened with `helmet` and explicit CORS origin (`env.corsOrigin`, `credentials: true`).

## Exam Security (Current)
- Fullscreen lock enforcement in `ObjectiveExam` (`useFullscreenEnforcement.js`, `FullscreenLock.jsx`).
- Restricted audio playback controls (`RestrictedAudioPlayer.jsx`).

## Testing Strategy

Module 2 restored six frontend scripts from `c85be38^`, without changing assertions
or private paper content. Backend tests pass 42/42, also with clean workspace
dependencies. Frontend flow passes 5/5, grading remains 5/13 (eight failures),
presentation tests pass 13/13, and the restored package validator reports 1,529
diagnostics. These failures remain release issues for Modules 4/5. The build
passes using workspace-local TEMP/TMP on Windows. Installed dependencies were
verified with lifecycle scripts disabled. A code-only build still needs the
authorized ignored paper tree required by loadTest.js.
- `npm --prefix frontend test` runs grading and exam-flow tests. Run `node --test frontend/scripts/examFlow.test.mjs` for the isolated Vite hook tests with in-memory storage and API doubles.
- **Test package validation:** `cd frontend && npm run validate-test` (runs `node scripts/validate-test.mjs`).
- `npm --prefix backend test` includes library service and HTTP tests for both API prefixes, with temporary packages and a mocked PostgreSQL pool. These tests check SQL predicates without executing them against PostgreSQL.

## Pending Security & Deployment Items
- Server deadlines and recovery across devices remain open.
- Audit logging for admin actions, batch assignments, and grading updates.
- Rate limiting on auth/OTP endpoints.
- Production deployment checklist & backup strategy for PostgreSQL + `backend/data/tests/`.
