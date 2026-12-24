# UI/UX Specification — BFF German CBT

## Design System & Theme
- **Brand:** `BFF` crimson badge (`#A8312D`) + **Bright Future Foundation / German CBT**
- **Primary Accent:** Primary Blue `#234C91` (hover `#1D4180`, navy `#14243B`, soft tint `#EEF2FF`, row hover `#EAF2FF`)
- **Surfaces:** `#FFFFFF` cards/topbar/sidebar, `#F4F6FA` page canvas & subtle backgrounds, `#E2E8F0` borders
- **Typography:** `#161B22` headings/values, `#6B7280` secondary/meta labels
- **Status Tints:** Approved `#DFF7E7`, Pending `#FFF4D6`, Rejected `#FFE5E5`
- **Canonical Spec:** `resources/ACTIVE_THEME.md`
- **Mode:** Light mode and IDE-inspired Dark mode (`[data-theme="dark"]` via `PortalNavbarActions` toggle).

## Pages & Role-Based Portals

### Auth (`frontend/src/pages/auth/AuthPage.jsx`, `styles/auth.css`)
- Split-screen locked to viewport (`height: 100vh; height: 100dvh; overflow: hidden`) — zero outer scrolling.
- Left panel: full-bleed hero image (`/auth-hero.jpg`, `object-fit: cover; object-position: center`).
- Right panel: centered card with BFF brand mark and modes: `login`, `signup`, `verify_otp`, `forgot`, `reset_otp`.
- Responsive: hides left image panel below `900px`.

### Shared Portal Shell (`frontend/src/styles/portal.css`)
- `app/AppShell/Header/PortalHeader.jsx` shows the BFF badge, admin or foundation branding, shared navbar actions and an avatar menu for profile access and sign out. Menus and landing sections live in `app/AppShell/navigation/`.
- Left sidebar (`.portal-sidebar`): grouped uppercase nav labels (`.portal-nav-label`) + icon items (`.portal-nav-item`) with a left vertical indigo accent bar on `.active`.
- Unified content & table utilities: `.portal-panel`, `.portal-tab-count`, `.portal-paper-icon`, `.portal-status-dot`, `.portal-icon-btn`, `.portal-btn-logout`.
- Dashboard utilities: `.portal-kpi-grid`, `.portal-kpi-card`, `.portal-section-card`, `.portal-card-grid-2`, `.portal-practice-card`, `.portal-pill`, `.portal-progress-*`.

### Admin Portal (`pages/admin/AdminPortal.jsx`)
- **PEOPLE:** `Users`, `Teachers`, `Students`, `Batches` (`Teachers` and `Students` reuse `UsersPage` with `initialTab`).
- **EXAMS:** `Exam sessions` (`ExamSessionsPage`), `Test library` (`TestLibraryPage`), `Categories` (`CategoriesPage`)
- **PERFORMANCE:** `Results` (`ResultsOverviewPage`), `Analysis` (`AnalysisReportPage`)
- **PRACTICE:** `Practice history` (`PracticeHistoryPage`)
- **ACCOUNT:** `My profile` (`ProfilePage`)

### Teacher Portal (`pages/teacher/TeacherPortal.jsx`)
- **OVERVIEW:** `Dashboard` (`TeacherDashboardPage`)
- **PEOPLE:** `My batches` (`TeacherBatchesPage`), `My students` (`TeacherStudentsPage`)
- **EXAMS** — `Exam sessions` (`ExamSessionsPage`), `Test library` (`TestLibraryPage`), `Question bank` (placeholder at `/teacher/questions`), `Writing review` (`WritingReviewPage`)
- **PERFORMANCE:** `Results` (`ResultsOverviewPage`), `Analysis` (`AnalysisReportPage`)
- **PRACTICE:** `Practice history` (`PracticeHistoryPage`)
- **ACCOUNT:** `My profile` (`ProfilePage`)

### Student Portal (`pages/student/StudentPortal.jsx`)
- **OVERVIEW:** `Dashboard` (`StudentDashboardPage`), `My courses` (`StudentCoursesPage`)
- **EXAMS:** `Practice tests` (`StudentPracticeLibraryPage`), `Assigned exams` (`StudentAssignedExamsPage`)
- **PERFORMANCE:** `My results` (`StudentResultsPage`), `Attempt history` (`PracticeHistoryPage`), `My performance` (`AnalysisReportPage`)
- **ACCOUNT:** `My profile` (`ProfilePage`)

### Exam & Test-Taking Views (`pages/exam/`, `pages/reports/`)
- `TestInstructionsPage` → `ObjectiveExamPage` / `WritingExamPage` → `ModuleTransitionPage` → `AttemptResultPage` (with `InteractiveReportModal` / PDF export). Leaving a test returns directly to `/student/practice` (or `/student/assigned`); clicking **Back to Dashboard** on `AttemptResultPage` navigates to `/student/dashboard`.
