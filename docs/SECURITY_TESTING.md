# Security & Testing — BFF German CBT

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
- `npm --prefix frontend test` runs grading and exam-flow tests. Run `node --test frontend/scripts/examFlow.test.mjs` for the isolated Vite hook tests with in-memory storage and API doubles.
- **Test package validation:** `cd frontend && npm run validate-test` (runs `node scripts/validate-test.mjs`).
- `npm --prefix backend test` includes library service and HTTP tests for both API prefixes, with temporary packages and a mocked PostgreSQL pool. These tests check SQL predicates without executing them against PostgreSQL.

## Pending Security & Deployment Items
- Server-side attempt timing & answer integrity enforcement (once attempt APIs are wired).
- Audit logging for admin actions, batch assignments, and grading updates.
- Rate limiting on auth/OTP endpoints.
- Production deployment checklist & backup strategy for PostgreSQL + `backend/data/tests/`.
