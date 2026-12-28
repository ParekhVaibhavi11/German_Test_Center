# Architecture — BFF German CBT

## Module 5 · Paper boundary

The library reads private packages. Attempts persist corrected snapshots in PostgreSQL. The scoring service uses shared/objectiveRows.mjs and returns filtered paper data and marks through the attempts API. The frontend imports only catalog metadata from the local tests tree.

## Technology Stack (PERN, JavaScript ESM)

- **PostgreSQL** — Primary relational store, raw SQL via `pg` (no ORM).
- **Express 4** — REST API server (`helmet`, `cors`, `express.json`, `multer`).
- **React 18 + Vite 5** — SPA client with `lucide-react` icons and custom CSS stylesheets.
- **Node.js** — Runtime for backend server, migrations, and test scripts.

## Repository Structure

```
German_Test_Center/
├── backend/
│   ├── tests/                     # Node built-in test runner (`npm test`)
│   ├── src/
│   │   ├── app.js                 # Express app, /api/v1 & /api alias mounting, error handler
│   │   ├── server.js              # HTTP server entry point
│   │   ├── config/                # env.js (zod-validated), db.js (pool + withTransaction)
│   │   ├── errors/                # AppError hierarchy (400/401/403/404/409/429)
│   │   ├── integrations/          # emailService.js (SMTP + non-prod OTP gating)
│   │   ├── utils/                 # logger.js (structured JSON), asyncHandler.js
│   │   ├── middleware/            # authMiddleware.js, errorHandler.js, rateLimiter.js, requestId.js, validate.js
│   │   └── modules/
│   │       ├── auth/              # routes, controller, service, repository, schema
│   │       ├── teacher/           # routes, controller, repository, schema
│   │       ├── student/           # routes, controller, repository
│   │       ├── admin/             # admin.routes.js (mounts users/batches/categories/upload)
│   │       ├── users/             # users.controller.js
│   │       ├── batches/           # batches.controller.js
│   │       ├── categories/        # categories.controller.js
│   │       └── library/           # Read service, repository, package reader, controllers and packageUtils.js
│   └── data/tests/                # Test package files & media assets (gitignored)
├── frontend/
│   └── src/
│       ├── app/                   # App.jsx (auth gate, student session), AppShell/, config.js, providers.jsx
│       ├── pages/
│       │   ├── auth/              # AuthPage.jsx, RegistrationPage.jsx
│       │   ├── account/           # ProfilePage.jsx
│       │   ├── admin/             # AdminPortal + Users/Batches/Categories/TestLibrary pages
│       │   ├── teacher/           # TeacherPortal + TeacherDashboard/Batches/Students/WritingReview pages
│       │   ├── student/           # StudentPortal + StudentDashboard/Courses/PracticeLibrary/AssignedExams/Results/TestSelection pages
│       │   ├── exam/              # TestInstructionsPage, ModuleTransitionPage, ObjectiveExamPage, WritingExamPage, LegacyHomePage
│       │   ├── sessions/          # ExamSessionsPage.jsx (shared Admin/Teacher)
│       │   └── reports/           # AnalysisReportPage, PracticeHistoryPage, ResultsOverviewPage, AttemptResultPage
│       ├── features/
│       │   ├── exam/              # components/ (GuidanceBanner, PassagePanel, SectionMeta, QuestionPalette, FullscreenLock), listening/, writing/, hooks/
│       │   ├── questions/         # QuestionBlock, questionRegistry, components/ (18 question types)
│       │   ├── reports/           # InteractiveReportModal.jsx
│       │   └── sessions/          # ScheduleExamModal.jsx
│       ├── components/common/     # BrandMark, Modal, PortalNavbarActions, SearchToolbar, StatusState, TestCard
│       ├── layouts/               # ProtectedRoute.jsx, TopBarLayout.jsx
│       ├── services/              # apiClient.js, api.js, api/ (admin, auth, attempts, catalog, sessions), attemptService, loadTest, testService
│       ├── hooks/                 # useCountdownTimer, useDebounce, useOutsideMenuClose, usePortalRoute
│       ├── stores/                # examStore.js
│       ├── schemas/               # auth.schema.js, registration.schema.js
│       ├── constants/             # constants.js
│       ├── utils/                 # formatters, fullscreen, report, storage, time, trie
│       └── styles/                # auth.css, portal.css, exam.css, etc.
└── docs/                          # Canonical documentation
```

## Routing & Auth Flow

1. `App.jsx` checks token via `GET /api/auth/me`.
2. Unauthenticated → `AuthPage`.
3. Admin enters the library. Other accounts pass through the existing approval and teacher OTP flow. Teachers and students land on their dashboards. Unsupported roles have no portal.
4. `app/AppShell/` selects a role menu and content component. `usePortalShell` delegates URL and browser history synchronization to `usePortalRoute`. Role pages keep batch and course selection state.
5. `StudentSession` mounts `useExamFlow` once per student. `features/exam/ExamWorkspace.jsx` switches between the portal and exam screens. Logout unmounts the session. See [exam flow](EXAM_SYSTEM.md).

## Library reads

The six category, list, details, question and bundle GET handlers delegate to `library.service.js`. It applies course and assignment rules using `library.repository.js` for parameterized SQL and `library.package.js` for package files. Authentication and staff checks stay on routes. Writes and asset streaming remain in the controller. See [API contracts](API_CONTRACTS.md).

## Key Architectural Decisions

- **Raw SQL over ORM:** Explicit migrations (`database/migrations/001` through `018`) and parameterized `pg` queries. The migration runner uses a dedicated client, advisory lock and per-file transactions.
- **Hybrid test storage:** Metadata/corrections in PostgreSQL (`test_papers`, `question_corrections`); full paper JSON and media assets on disk under `backend/data/tests/`.
- **Shared portal shell:** Admin, Teacher, and Student all reuse `portal.css` (`.portal-shell`, `.portal-topbar`, `.portal-sidebar`, `.portal-main`, KPI/progress utilities).
