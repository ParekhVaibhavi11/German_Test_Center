# Security & Testing — BFF German CBT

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
