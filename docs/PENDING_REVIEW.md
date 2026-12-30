# Pending review across Modules 01–18

> **Historical Register (Modules 01–02 · 2026-12-24):** Paths below reflect the pre-refactor layout (`src/features/` → `frontend/src/pages/`, `backend/src/modules/` → `backend/src/features/`). See `DEVELOPMENT_STATUS.md` for current status of subsequent phases.

One register for all modules. IDs identify the originating module. Dates, priority, status and resolution history apply to each row in its section. Add evidence as modules are reviewed. Paths use German_Test_Center as root, with src relative to frontend.

## Module 01 · 2026-12-24 · Deferred

Resolution history for M01-01 through M01-11 — recorded from Module 01 and carried forward unchanged on 2026-12-24. No corrective work approved in Module 02.

| Issue | Priority | Affected files | Current behavior and evidence | Expected behavior | Recommended future solution | Verification required |
|---|---|---|---|---|---|---|
| M01-01 Grading fixture | High | frontend/scripts/grading.test.mjs, frontend/tests/A1-unit 1/config.json | **Resolved lookup (2026-12-24):** switched `UNIT` to `A1-unit 1` and kept `config.id` storage keys. ENOENT gone; remaining 8 failures reflect real `A1-unit 1` content/key drift tracked under M01-02. | Tests resolve existing IDs. | Audit remaining content drift with content owners. | Rerun all 13 grading cases after package cleanup. |
| M01-02 Package validation | High | frontend/scripts/validate-test.mjs, frontend/tests, backend/data/tests | validate-test reports 1,529 diagnostics including question IDs, unmatched answer keys and package inconsistencies. | Consistent question and key mappings. | Audit by package with content owners. | Rerun validation and compare scoring against approved answers. |
| M01-03 Ignored work | High | .gitignore, docs/, backend/tests/ | **Fixed (2026-12-24):** narrowed ignores to `frontend/tests/` and `backend/data/`. | Approved tests and docs survive cloning. | Run `git status` / `git ls-files` audit before commit. | Confirm no private paper assets are staged. |
| M01-04 Failed submission | Critical | src/features/exam/hooks/useExamSubmission.js, useExamFlow.js, ExamWorkspace.jsx | **Implemented (2026-12-24):** blocks progression on failed server save, adds `isSubmitting` guard, writes `moduleStatuses` after ACK, shows retry banner. | Confirm durable submission before proceeding. | Add live offline/timeout browser verification. | Exam flow test 5/5 passed; live DB check still pending. |
| M01-05 PostgreSQL | High | backend/src/modules/library/library.repository.js | Module 01 SQL checks used mocks. | Live reads match contracts. | Exercise scoped fixtures in a disposable database. | Compare all six reads across roles and both prefixes. |
| M01-06 Fullscreen | High | useFullscreenEnforcement.js, FullscreenLock.jsx | Fixture launch did not establish enforcement. | Timed exams enforce lock. | Run interactive browser checks. | Deny, exit, re-enter and confirm timer behavior. |
| M01-07 Recovery | High | src/features/exam/hooks/useExamFlow.js, ExamWorkspace.jsx | Practice exit tested, interrupted recovery unverified. | Resume permitted drafts accurately. | Exercise interrupted attempts. | Compare answers, module and time after reload and reconnect. |
| M01-08 Revisions | High | useExamSubmission.js, AttemptResultPage.jsx | No original revision audit in fixture run. | Originals remain intact. | Audit revision reads and writes with seeded attempts. | Compare original records before and after correction. |
| M01-09 Question coverage | High | src/features/exam/ExamWorkspace.jsx, frontend/scripts/grading.test.mjs | Sample launch and submission cover only part of the German types. | All types render, persist and score correctly. | Build a representative fixture matrix. | Include grammar, writing, dialogue, image, puzzle and audio cases. |
| M01-10 Live roles | High | backend/src/modules/admin/admin.routes.js, backend/src/modules/library/library.routes.js | Mocked role menus do not establish server permission enforcement. | Role and enrollment boundaries hold. | Use isolated accounts for allow and deny cases. | Check direct APIs, scoped data and deep links. |
| M01-11 Question bank | Normal | src/pages/teacher/TeacherPortal.jsx | Teacher navigation opens a placeholder in Edge. | Preserve placeholder until scope approved. | Define permitted question workflows before implementation. | Check route now and actions after approval. |

## Modules 02–18

Append unresolved findings here as each module progresses. Modules 03–18 have no implementation review yet.
