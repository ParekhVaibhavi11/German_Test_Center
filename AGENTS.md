# AGENTS.md — BFF German CBT Agent Instructions

Permanent instructions for AI coding agents working on the BFF German CBT project.

## Documentation Reference Rules

Always read `AGENTS.md` and the relevant current sections of `docs/DEVELOPMENT_STATUS.md` before starting a task.

| Task Area | Read First |
| --- | --- |
| Feature requirements & business rules | `docs/REQUIREMENTS.md` |
| Architecture or integration changes | `docs/ARCHITECTURE.md` |
| Database schema & migrations | `docs/DATABASE.md` |
| API development & frontend/backend integration | `docs/API_CONTRACTS.md` |
| Frontend, routes, navigation & styling | `docs/UI_UX.md` |
| Test packages, exam engine, timers & grading | `docs/EXAM_SYSTEM.md` |
| Security, permissions & testing | `docs/SECURITY_TESTING.md` |

## Development Rules

- Follow the approved PERN architecture using **JavaScript** (ESM, `"type": "module"`).
- Backend uses raw PostgreSQL via `pg` (no ORM) and Express.
- Maintain a single source of truth for each specification.
- Enforce business rules, permissions, and data consistency on the **backend**.
- Preserve the approved UI design system (`portal.css`, `auth.css`, indigo `#4f46e5` + BFF crimson `#991b1b`).
- Do not introduce unapproved architectural changes, extra APIs, or duplicate functionality.
- Ask for user approval before major edits and present clear, minimal changes.
- Verify functionality before marking any task complete.

## Token Optimization Rules

- Never read the entire repository or all documentation files unnecessarily.
- Exclude `node_modules/`, `dist/`, `backend/data/`, caches, and unrelated files from searches.
- Use targeted searches and line ranges (`StartLine` / `EndLine`).
- Avoid repeated file reads, full-file rewrites, and unnecessary code generation.
- Keep documentation concise, structured, and easy to search.
- Reference existing specs instead of repeating their contents.
- Keep final task summaries concise.

## Continuous Maintenance Rules

- Update `docs/DEVELOPMENT_STATUS.md` after every meaningful task.
- Update `docs/DATABASE.md` whenever the schema changes.
- Update `docs/API_CONTRACTS.md` whenever API contracts change.
- Update `docs/UI_UX.md` whenever routes, navigation, or UI behavior change.
- Update `docs/EXAM_SYSTEM.md` whenever exam behavior changes.
- Update other docs only when affected by the implementation.
- Record approved requirement changes and architectural decisions in their canonical documents.
- Never claim untested or partially implemented functionality is complete.


## Backend Standards

- Use layered architecture for new/refactored modules: `Routes → Controllers → Services → Repositories → Database` (`*.routes.js`, `*.controller.js`, `*.service.js`, `*.repository.js`, `*.schema.js`).
- Wrap async route handlers with `utils/asyncHandler.js` and throw `errors/AppError.js` subclasses so errors flow through the centralized `middleware/errorHandler.js`.
- Keep feature schemas in `backend/src/features/<name>/validators/` and export routed features from `index.js`. Validate request bodies, params, and queries with `zod` via `middleware/validate.js`; validate environment variables in `config/env.js`.
- Use parameterized SQL (`pg`), `withTransaction` in `config/db.js` for multi-step writes, `middleware/rateLimiter.js`, `middleware/requestId.js`, and `utils/logger.js` (never log OTPs, tokens, or secrets).
- Mount new endpoints under `apiRouter` (served at both `/api/v1` and `/api` alias) and verify changes with `npm --prefix backend test`.

## Frontend Standards

- Use `frontend/src/shared/api/client.js` through `pages/<name>/api/`. Colocate page components, hooks, utilities, schemas, constants and tests as needed.
- Use `@tanstack/react-query` for server state, `zustand` (`stores/`) for shared client state, and `react-hook-form` + `zod` (`schemas/`) for form validation.
- Use `layouts/TopBarLayout.jsx`, `layouts/ProtectedRoute.jsx`, and `components/common/StatusState.jsx` for consistent navigation and UI states.
