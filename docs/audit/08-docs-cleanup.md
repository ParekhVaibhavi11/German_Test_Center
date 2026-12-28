# 08 · Documentation and tooling disposition

File walk before audit outputs. G changes are proposals only. I is reference-only, keep in place. Script and config scan of source extensions, manifests, Dockerfiles and Compose found G backend/src/features/library/services/library.package.js:15 mentions .kilo and I frontend/src/shared/themes/christmas.css:2 references README.md. No other literal Markdown path dependency detected in that scan. Dynamic tools, local agent settings, nested worktree scripts and external CI remain UNVERIFIED. No deletion proposed. Exclude .git, installed dependencies and generated output from this inventory.

G AGENTS.md:5–17 and maintenance rules refer to canonical docs. Change those instructions and links in the same approved PR as any consolidation. database/seedTests.js:10–22 copies whole package directories. Removing package notes may affect hashes or provenance. Keep all package notes through migration.

## German_Test_Center · 48 original Markdown files

|Path|Proposal|Reason|
|---|---|---|
|AGENTS.md|rewrite|Align new paths, naming decisions, tests and canonical links|
|README.md|rewrite|Single setup, scripts, smoke test and links|
|antigravity-skill-creator.md|keep|Confirm tooling owner and invocation before archiving|
|backend/data/tests/.kilo/worktrees/purple-truck/README.md|keep|Nested tooling, ownership UNVERIFIED|
|backend/data/tests/.kilo/worktrees/purple-truck/scripts/README.md|keep|Nested tooling, ownership UNVERIFIED|
|backend/data/tests/A2 Regular 1/README.md|keep|Content provenance and package integrity|
|backend/data/tests/A2 Regular 2/README.md|keep|Content provenance and package integrity|
|backend/data/tests/A2 Regular 3/README.md|keep|Content provenance and package integrity|
|backend/data/tests/A2 Regular 4/README.md|keep|Content provenance and package integrity|
|backend/data/tests/Fastrack 2/README.md|keep|Content provenance and package integrity|
|backend/data/tests/Fastrack 3/README.md|keep|Content provenance and package integrity|
|backend/data/tests/Regular 10/README.md|keep|Content provenance and package integrity|
|backend/data/tests/Regular 11/README.md|keep|Content provenance and package integrity|
|backend/data/tests/Regular 3/README.md|keep|Content provenance and package integrity|
|backend/data/tests/Regular 4/README.md|keep|Content provenance and package integrity|
|backend/data/tests/Regular 5/README.md|keep|Content provenance and package integrity|
|backend/data/tests/Regular 6/README.md|keep|Content provenance and package integrity|
|backend/data/tests/Regular 7/README.md|keep|Content provenance and package integrity|
|backend/data/tests/Regular 8/README.md|keep|Content provenance and package integrity|
|backend/data/tests/Regular 9/README.md|keep|Content provenance and package integrity|
|docs/API_CONTRACTS.md|rewrite|Route roles, validation, examples and prefix policy into API.md|
|docs/ARCHITECTURE.md|rewrite|Boundaries and revised tree|
|docs/DATABASE.md|merge|Architecture for model, deployment for migration and restore|
|docs/DEVELOPMENT_STATUS.md|rewrite|Date checks, distinguish 25 vs 93 and replace stale admission counts|
|docs/EXAM_SYSTEM.md|merge|DATA-FORMAT.md for schema, timing and marking|
|docs/PENDING_REVIEW.md|keep|Preserve unresolved IDs, evidence and decisions|
|docs/REQUIREMENTS.md|keep|Owner business rules and role permissions|
|docs/SECURITY_TESTING.md|merge|DEPLOYMENT.md and CI checklist with role cases|
|docs/UI_UX.md|merge|Architecture UI conventions and test matrix|
|frontend/PROJECT_DOCUMENTATION.md|merge|Architecture and exam guide after checking drift|
|frontend/README.md|merge|Root setup and frontend scripts|
|frontend/tests/.kilo/worktrees/purple-truck/README.md|keep|Nested tooling, ownership UNVERIFIED|
|frontend/tests/.kilo/worktrees/purple-truck/scripts/README.md|keep|Nested tooling, ownership UNVERIFIED|
|frontend/tests/A2 Regular 1/README.md|keep|Content provenance and package integrity|
|frontend/tests/A2 Regular 2/README.md|keep|Content provenance and package integrity|
|frontend/tests/A2 Regular 3/README.md|keep|Content provenance and package integrity|
|frontend/tests/A2 Regular 4/README.md|keep|Content provenance and package integrity|
|frontend/tests/Fastrack 2/README.md|keep|Content provenance and package integrity|
|frontend/tests/Fastrack 3/README.md|keep|Content provenance and package integrity|
|frontend/tests/Regular 10/README.md|keep|Content provenance and package integrity|
|frontend/tests/Regular 11/README.md|keep|Content provenance and package integrity|
|frontend/tests/Regular 3/README.md|keep|Content provenance and package integrity|
|frontend/tests/Regular 4/README.md|keep|Content provenance and package integrity|
|frontend/tests/Regular 5/README.md|keep|Content provenance and package integrity|
|frontend/tests/Regular 6/README.md|keep|Content provenance and package integrity|
|frontend/tests/Regular 7/README.md|keep|Content provenance and package integrity|
|frontend/tests/Regular 8/README.md|keep|Content provenance and package integrity|
|frontend/tests/Regular 9/README.md|keep|Content provenance and package integrity|

## BFF-IELTS-CBT-1 · 45 original Markdown files

|Path|Proposal|Reason|
|---|---|---|
|CONTRIBUTING.md|keep|Reference evidence only|
|README.md|keep|Reference evidence only|
|backend/db/README.md|keep|Reference evidence only|
|backend/scripts/README.md|keep|Reference evidence only|
|backend/src/features/analytics/README.md|keep|Reference evidence only|
|backend/src/features/appearance/README.md|keep|Reference evidence only|
|backend/src/features/attempts/README.md|keep|Reference evidence only|
|backend/src/features/auth/README.md|keep|Reference evidence only|
|backend/src/features/batches/README.md|keep|Reference evidence only|
|backend/src/features/health/README.md|keep|Reference evidence only|
|backend/src/features/library/README.md|keep|Reference evidence only|
|backend/src/features/notifications/README.md|keep|Reference evidence only|
|backend/src/features/results/README.md|keep|Reference evidence only|
|backend/src/features/scoring/README.md|keep|Reference evidence only|
|backend/src/features/sessions/README.md|keep|Reference evidence only|
|backend/src/features/users/README.md|keep|Reference evidence only|
|docs/ARCHITECTURE.md|keep|Reference evidence only|
|docs/AWS_DEPLOYMENT_GUIDE.md|keep|Reference evidence only|
|docs/FOLDER_STRUCTURE.md|keep|Reference evidence only|
|docs/PORTALS.md|keep|Reference evidence only|
|docs/README.md|keep|Reference evidence only|
|docs/backend/ANALYTICS.md|keep|Reference evidence only|
|docs/backend/ATTEMPTS.md|keep|Reference evidence only|
|docs/backend/DATABASE.md|keep|Reference evidence only|
|docs/backend/LIBRARY.md|keep|Reference evidence only|
|docs/backend/RBAC.md|keep|Reference evidence only|
|docs/backend/SECURITY.md|keep|Reference evidence only|
|docs/backend/SESSIONS.md|keep|Reference evidence only|
|frontend/src/pages/analysis/README.md|keep|Reference evidence only|
|frontend/src/pages/auth/README.md|keep|Reference evidence only|
|frontend/src/pages/batches/README.md|keep|Reference evidence only|
|frontend/src/pages/exam/README.md|keep|Reference evidence only|
|frontend/src/pages/exam-results/README.md|keep|Reference evidence only|
|frontend/src/pages/library/README.md|keep|Reference evidence only|
|frontend/src/pages/notifications/README.md|keep|Reference evidence only|
|frontend/src/pages/practice/README.md|keep|Reference evidence only|
|frontend/src/pages/practice-history/README.md|keep|Reference evidence only|
|frontend/src/pages/results/README.md|keep|Reference evidence only|
|frontend/src/pages/sessions/README.md|keep|Reference evidence only|
|frontend/src/pages/users/README.md|keep|Reference evidence only|
|frontend/src/shared/themes/README.md|keep|Reference evidence only|
|old doc/IELTS_Deployment_Options_Report.md|keep|Reference evidence only|
|old doc/PHASE_3_HANDOVER.md|keep|Reference evidence only|
|old doc/RESTRUCTURE_PLAN.md|keep|Reference evidence only|
|old doc/phase_1_and_2_changes_report.md|keep|Reference evidence only|


## Tooling directories and final set

Path | Proposal | Why
---|---|---
G frontend/tests/.kilo and backend/data/tests/.kilo, each worktrees/purple-truck and scripts/ | keep, exclude from future release packaging | Separate nested tooling. Verify owner and outstanding work. Never treat a worktree as seed content.
G database/, backend/tests/, frontend/scripts/ | keep, map via 06 | Migration, tests and content checks in package manifests
I .claude/ | keep only in I | Local settings. No copying
I backend/scripts/, backend/db/, backend/tests/ and feature tests | keep only in I | Reference conventions, no import of deployment-specific scripts
G docs/audit/01-inventory.md through 08-docs-cleanup.md, PLAN.md, PROGRESS.md, PROJECT-GUIDE.md | keep as dated decision record | Archive only after accepted findings have permanent homes

Core reader set – README.md, docs/ARCHITECTURE.md, docs/API.md, docs/DEPLOYMENT.md, docs/DATA-FORMAT.md, docs/REQUIREMENTS.md. Retain AGENTS.md and required tracking files separately. Validate all links, package scripts, Docker contexts, migration paths, documentation references and agent discovery before retiring any duplicate.
