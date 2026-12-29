# Architecture — BFF German CBT

## Module 5 · Paper boundary

The library reads private packages. Attempts persist corrected snapshots in PostgreSQL. The scoring service uses shared/objectiveRows.mjs and returns filtered paper data and marks through the attempts API. The frontend imports only catalog metadata from the local tests tree.

## Technology Stack (PERN, JavaScript ESM)

- **PostgreSQL** — Primary relational store, raw SQL via `pg` (no ORM).
- **Express 4** — REST API server (`helmet`, `cors`, `express.json`, `multer`).
- **React 18 + Vite 5** — SPA client with `lucide-react` icons and custom CSS stylesheets.
- **Node.js** — Runtime for backend server, migrations, and test scripts.

## Repository Structure

| Location | Ownership |
| --- | --- |
| `frontend/src/app/` and `frontend/src/config.js` | Application shell, session and configuration |
| `frontend/src/pages/<page>/` | Page entry, API calls, components, hooks, schemas, utilities, constants, styles and tests as needed |
| `frontend/src/shared/` | HTTP transport, query cache, errors and shared styles |
| `frontend/src/services/` | Cross-page paper loading and storage adapters |
| `frontend/src/components/` | Reusable UI and the companion |
| `backend/src/core/` | Configuration, middleware, integrations and shared utilities |
| `backend/src/features/<feature>/` | Routed features export a router from `index.js`. Keep controllers, validators, services, repositories and tests with the feature. |
| `backend/tests/` | HTTP and database integration tests, plus shared unit tests |
| `backend/db/` | Migration runner and SQL migrations |
| `backend/scripts/db/` | Database verification and seed commands |
| `German-tests/` | Private source catalog for seeding and offline tests |
| `backend/data/tests/` | Writable runtime packages and uploads |

The admin router checks authentication, approval and role before mounting users,
batches and categories. Both API prefixes share the same routers. Page code
uses the owning API module even when another page also consumes the endpoint.

## Routing & Auth Flow

1. `App.jsx` checks token via `GET /api/auth/me`.
2. Unauthenticated → `AuthPage`.
3. Admin enters the library. Other accounts pass through the existing approval and teacher OTP flow. Teachers and students land on their dashboards. Unsupported roles have no portal.
4. `app/AppShell/` selects a role menu and content component. `usePortalShell` delegates URL and browser history synchronization to `usePortalRoute`. Role pages keep batch and course selection state.
5. `StudentSession` mounts `useExamFlow` once per student. `pages/exam/ExamWorkspace.jsx` switches between the portal and exam screens. Logout unmounts the session. See [exam flow](EXAM_SYSTEM.md).

## Library reads

The six category, list, details, question and bundle GET handlers delegate to `library.service.js`. It applies course and assignment rules using `library.repository.js` for parameterized SQL and `library.package.js` for package files. Authentication and staff checks stay on routes. Writes and asset streaming remain in the controller. See [API contracts](API_CONTRACTS.md).

## Key Architectural Decisions

- **Raw SQL over ORM:** Explicit migrations (`backend/db/migrations/`) and parameterized `pg` queries. The migration runner uses a dedicated client, advisory lock and per-file transactions.
- **Hybrid test storage:** Metadata/corrections in PostgreSQL (`test_papers`, `question_corrections`); full paper JSON and media assets on disk under `backend/data/tests/`.
- **Shared portal shell:** Admin, Teacher, and Student all reuse `portal.css` (`.portal-shell`, `.portal-topbar`, `.portal-sidebar`, `.portal-main`, KPI/progress utilities).
