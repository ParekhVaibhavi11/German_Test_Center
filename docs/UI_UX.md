# UI/UX Specification — BFF German CBT

## Student paper review · Phases 7.2 and 7.3

The compact review header combines Results, theme, paper title, module, version and scores. Original and Revised show marks for the selected module. Select the marks to compare modules and see the objective total across multiple objective modules. The selected version is highlighted. Unsaved changes are labelled beside the module name.

Listening places replay controls beside part navigation. The footer lists the current part’s questions. Review shares the live objective layout and Writing workspace, including the adjustable divider and mobile links. Writing displays the submitted task, score or pending state, and expandable feedback.

## Grammar and Writing · Phase 6

Single-column Grammar questions fill the available width inside the standard exam padding during tests and student review.

Grammar uses compact question cards and the Reading divider for sections with separate documents. Word searches keep the row positions in the paper. Writing shows one task at a time. Tabs show the number of responses started. The desktop divider adjusts the prompt width. Smaller screens stack the prompt and answer and provide jump buttons. Letter word counts appear beside the editor. The selected module, part and task stay visible when the window changes size.

## Reading · Phase 5

On desktop, drag the divider or use arrow keys to resize the passage. Enter or a double-click restores 48%. At 980 pixels and below, Passage and Questions links jump between stacked panels. Sections with embedded website or notice choices and no separate documents use one column.

## Listening · Phase 4

Listening keeps the compact exam header. The start dialog shows the paper or part title and any reading countdown. The audio badge follows media events. Text choices use full rows, with paired choices side by side. Desktop gap answers sit beside their prompts. Picture options keep the full image visible and stack on phones. Ordering grids use separate picture and destination column counts where supplied.

## Shared exam layout · Phase 3

The desktop header combines module progress, paper title, save status and timer. The practice Back button opens the discard dialog. Scheduled exams hide it. Module indicators preserve the assigned order and transition flow. Draft status reflects browser storage and preview never saves. Header times and session details appear only when supplied.

The second row combines part tabs with listening controls. During reading time, the countdown and start button replace the waiting status. Narrow layouts wrap these controls. Paper instructions stay visible and generated section guidance expands on demand.

Part tabs and the footer palette share the same response check. The active tab shows the actual question ranges, including gaps. On narrow screens, tabs and question numbers scroll horizontally while the content scrolls between the controls. Writing keeps its task layout and uses the shared header and footer.

## Module Ready Card & Flow — 2026-12-29

- Removed the standalone `TestInstructionsPage` step from `ExamWorkspace.jsx` and `useExamFlow.js`. Both `practice` and `exam` modes now open `ModuleTransitionPage.jsx` ("Exam Ready to Begin") at the start of every module and between modules in full tests (excluding Library `isPreview` mode).
- `ModuleTransitionPage.jsx` displays the BFF badge, module pills, German CBT test metadata (item/task count, module duration, maximum marks), a `Listening Audio Buffer` readiness row + Web Audio API **Headphone Sound Check** (`Play Sample Sound` / `Stop Sample Sound`) for `listening`, and a manual **Start &lt;Module&gt; →** CTA (with inline retry/back on exam start errors). When an attempt is active (`isAttemptActive`), fullscreen stays active across module transitions (`exitOnUnmount: false`) with the same `FullscreenLock` warning card on Esc/tab switch, a **Home** (**Leave practice?**) button in practice mode, and no Home button (plus **Submit & leave exam?** on back navigation) in exam mode.
- `ListeningStartOverlay.jsx` and `ExamRunner.jsx` now show a dark translucent full-screen audio notice (`You will be listening to an audio clip during this test... To continue, click Play.`) per part whenever a listening part has its own unplayed audio (`perTaskAudio`), as well as once for single-audio listening tests.
- `FullscreenLock.jsx`, `useFullscreenEnforcement.js`, `ExamRunner.jsx`, and `WritingExam.jsx` now enforce fullscreen/leave rules: both practice and exam modes show **Warning: Cheating Attempt Detected** (`Warning X of 3` + 10s auto-submit countdown) on fullscreen exit/tab switch; practice mode shows **Leave practice?** (`Discard and go back`) on Home, while exam mode removes the Home button and prompts **Submit & leave exam?** on browser back navigation.
- `SessionRoster.jsx` and `ExamSessionsPage.jsx` display per-student `warning_count` badges, a **Warnings** summary metric, and accurate completed-attempt states (`submitted`, `pending_review`, `graded`) across both the **Participants** modal (with a **View attempts** shortcut) and the **Attempts** roster.

## Student Exam Sessions UI — 2026-12-29

- `frontend/src/pages/sessions/components/StudentSessions.jsx` and scoped `StudentSessions.css` now use the `.ud` directory shell (`ud-head`, `DirectoryTabs` with live status counts, `DirectorySearch`, and `Clear filters`) matching `BatchSessions.jsx` and light/dark theme tokens.
- Added an **Active Exam** spotlight banner above the table for currently open, unfinished exams with remaining-time countdown and direct **Start exam** / **Resume exam** CTA, plus live relative countdowns (`Starts in ...` / `Closes in ...`), CEFR level pills, separate **Session** and **Your attempt** status pills, and Retry / empty-state reset actions.

## Module 5 · Student review

The runner uses question IDs from the API. Student results offer Review paper for submitted practice and scheduled attempts, including pending manual grading. The review shows server marks and reveals individual answers on request. Submitted answers remain visible separately from revisions. Staff retain their existing results and grading views.

## Module 4 paper rendering — 2026-12-28

Instructions count nested answer slots. Unit 1 uses the dialogue word bank and
retains the ungraded Paola line. Worked image choices are locked. Sections can
display a second illustration. Unknown types render an alert. Review rows include
sentence context, image labels and crossword clues when supplied.

## Module 3 scheduled screens — 2026-12-28

Open sessions with in-progress attempts offer Resume. Instructions show the scheduled
sequence, disable repeat start clicks and display retryable errors with Retry. Permanent
denials offer Back to Exam sessions. The runner stays mounted on unconfirmed saves.
Retry submission reuses the retained answers. Leaving invalidates delayed responses.

## Test library checkpoint — 2026-12-26

Admin and Teacher share `pages/admin/TestLibraryPage.jsx`. The directory uses the IELTS header/tabs/search/table/pager language with German CEFR/category filters and bulk tools. At most 25 filtered tests appear per page; this page has no 50/100 option. Filtering resets the page, mutations clamp it, and page/filter changes reset the content scroll. Pagination remains client-side over the existing catalog response. Selection controls target the displayed page; selections elsewhere persist with an explicit outside-page count and Clear action.

Action menus use the shared body-portaled RowMenu, with grouping, icons, destructive styling, keyboard navigation and closure on outside press/Escape/scroll/resize. Library modals and quick selection opt into body portals to avoid table/navigation clipping; other callers keep their defaults. Details show safe metadata, module counts/durations, validation messages and correction metadata, with loading/failure/retry states. Unknown checks are Unchecked; missing metadata stays Unavailable. Existing German lifecycle, preview, upload, corrections and timings remain unchanged. Focused evidence and limitations are in [Module 02](../../02_design_system.md).

## Profile page checkpoint — 2026-12-26

Latest user decision removes the German-specific details disclosure from every role's Profile. Common IELTS-style sections remain; the mobile-number pencil still opens the existing full edit form. Earlier descriptions of the expandable section below are historical.

Student, Teacher and Admin Profile now use the IELTS centered 960px layout and reference card/detail/settings styling in `frontend/src/pages/account/ProfilePage.{jsx,css}`. Identity and Personal information appear first. Students see Enrollment, teachers see Teaching assignments, and administrators have no enrollment section. Account settings contain Change password, Dark mode and Drizzle. German-specific details are collapsed by default after settings and before logout, retaining qualification/address/member ID, course/CEFR and full batch information. The edit pencil and expandable section retain full German profile editing, with admin-only email changes. Password changes retain current/new/confirm fields and the existing API. Status labels use German approval/batch data; missing enrollment dates remain Unavailable. No seasonal App theme control is added. Focused comparison/check evidence is in [Module 02](../../02_design_system.md).

## Current source checkpoint and proposed alignment (2026-12-25)

**2026-12-26 implementation update.** P0–P5 are approved. Shared styling includes actual logo/user identity, direct logout, phone navigation and theme-aware controls/cards/tables. Drizzle has a Profile switch and German adapters and remains outside active runners. `/admin/notifications`, `/teacher/notifications`, `/student/notifications` show a card inbox backed by existing latest-50 APIs. Reading views support temporary highlights/notes, question flags and shared reset confirmations. Evidence and remaining checks live in [Module 02](../../02_design_system.md). Full visual parity remains unverified. Earlier pending-approval and companion-exclusion statements are historical.

- The current UI audit and approval record is [Module 02](../../02_design_system.md). This task changed documentation only. Both IELTS light/dark themes, layout parity with current German behavior, and a dedicated Notifications page are in the proposed scope; German UI implementation has not been approved in this audit.
- Current styles live in `frontend/src/shared/styles/`; auth uses `frontend/src/pages/auth/AuthPage.css`. Core light/dark tokens already match IELTS; several directories/session views and auth components were previously aligned. Legacy `base.css` root colors/font and custom page/modal styles still need computed-style and browser review.
- Current landings: Admin `library`, Teacher `students`, Student `practice`. There are 11/9/6 role menu entries respectively. Teacher/student dashboards, student courses page and teacher Question bank placeholder were removed in recorded earlier work; current navigation and portal switches confirm they are absent. Preserve course/CEFR functionality in existing controls.
- Current URLs retain German IDs, including student `/student/assigned` and `/student/performance`. No Notifications page exists yet; proposed additive role URLs and latest-50 API limitations are detailed in Module 02. Existing dropdown notification refresh is 60 seconds while visible.
- The older sections below describe earlier UI versions and contain stale paths, colors, navigation and placeholders. Use current source, [development status](DEVELOPMENT_STATUS.md) and the module audit for the latest implementation. They remain here as historical context pending approved UI implementation and a specification refresh.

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
- **EXAMS:** `Exam sessions` (`ExamSessionsPage`), `Test library` (`TestLibraryPage`), `Categories` (`CategoriesPage` — uses shared `DirectoryUI` `.ud` shell, level `DirectoryTabs`, `DirectorySearch`, `.ud-table` with portaled `RowMenu`, `Pagination`, and `Modal` dialogs for create/rename/delete/assign tests)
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

- 2026-12-25 UI parity implementation started after approval of P0–P5. Initial P0 changes use existing BFF logo in the shared header, show user/role identity, and restore token-based root typography and theme colors. IELTS untouched. Companion, remaining shell controls, page alignment and browser visual verification remain pending. This is partial implementation, not visual sign-off.

## Worksheet review · 2026-12-29

Writing review displays numbered structured prompts with each submitted answer and a dash for an omitted response. These tasks use the existing manual marking field. A saved maximum takes precedence over the configured task marks.

