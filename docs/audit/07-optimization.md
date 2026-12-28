# 07 · Baseline and behavior-preserving improvements

Python splitlines counts physical lines including blanks, comments, tests and migrations. Files grouped by root and suffix. Excludes package content, Git, dependencies, lockfiles, build output and worktrees. Build output below measured solely on fresh temporary output.

## German_Test_Center · 60223 lines

|Area|Files|Lines|
|---|---|---|
|backend|82|8768|
|frontend|258|49566|
|database|23|1870|
|root|1|19|

|Extension|Lines|
|---|---|
|.js|17265|
|.jsx|24482|
|.mjs|1015|
|.css|17076|
|.sql|385|

|Largest or >500-line JSX|Lines|Candidate change|Expected saving|Risk|
|---|---|---|---|---|
|frontend/src/shared/styles/portal.css|2522|split by selector family|smaller review surface, no LOC target|medium, test cascade / state / exports|
|frontend/src/pages/users/UsersPage.jsx|2113|extract view, data and dialogs behind current exports|smaller review surface, no LOC target|medium, test cascade / state / exports|
|frontend/src/shared/styles/exam.css|1628|split by selector family|smaller review surface, no LOC target|medium, test cascade / state / exports|
|frontend/src/pages/library/LibraryPage.jsx|1509|extract view, data and dialogs behind current exports|smaller review surface, no LOC target|medium, test cascade / state / exports|
|database/seedData.js|1256|isolate coherent operations with contract tests|smaller review surface, no LOC target|medium, test cascade / state / exports|
|frontend/src/pages/notifications/NotificationCenter.css|1200|split by selector family|smaller review surface, no LOC target|medium, test cascade / state / exports|
|frontend/src/shared/styles/directory.css|1130|split by selector family|smaller review surface, no LOC target|medium, test cascade / state / exports|
|frontend/src/components/companion/companion.css|920|split by selector family|smaller review surface, no LOC target|medium, test cascade / state / exports|
|frontend/src/shared/styles/legacy/performance-history.css|914|split by selector family|smaller review surface, no LOC target|medium, test cascade / state / exports|
|frontend/src/shared/styles/questions.css|909|split by selector family|smaller review surface, no LOC target|medium, test cascade / state / exports|
|backend/src/features/attempts/repositories/attempts.repository.js|862|isolate coherent operations with contract tests|smaller review surface, no LOC target|medium, test cascade / state / exports|
|frontend/src/shared/styles/catalog.css|800|split by selector family|smaller review surface, no LOC target|medium, test cascade / state / exports|
|backend/src/features/users/controllers/users.controller.js|788|isolate coherent operations with contract tests|smaller review surface, no LOC target|medium, test cascade / state / exports|
|frontend/src/pages/practice-review/PracticeReview.jsx|759|extract view, data and dialogs behind current exports|smaller review surface, no LOC target|medium, test cascade / state / exports|
|frontend/src/shared/styles/parity.css|755|split by selector family|smaller review surface, no LOC target|medium, test cascade / state / exports|
|frontend/src/components/companion/Companion.jsx|722|extract view, data and dialogs behind current exports|smaller review surface, no LOC target|medium, test cascade / state / exports|
|frontend/src/utils/report.js|653|isolate coherent operations with contract tests|smaller review surface, no LOC target|medium, test cascade / state / exports|
|frontend/src/pages/admin/CategoriesPage.jsx|620|extract view, data and dialogs behind current exports|smaller review surface, no LOC target|medium, test cascade / state / exports|
|frontend/src/components/companion/companionFlights.js|616|isolate coherent operations with contract tests|smaller review surface, no LOC target|medium, test cascade / state / exports|
|frontend/src/pages/profile/ProfilePage.jsx|607|extract view, data and dialogs behind current exports|smaller review surface, no LOC target|medium, test cascade / state / exports|
|frontend/src/pages/results/WritingReviewPage.jsx|605|extract view, data and dialogs behind current exports|smaller review surface, no LOC target|medium, test cascade / state / exports|
|frontend/src/pages/results/components/ResultDetail.jsx|600|extract view, data and dialogs behind current exports|smaller review surface, no LOC target|medium, test cascade / state / exports|
|frontend/src/shared/styles/reports.css|590|split by selector family|smaller review surface, no LOC target|medium, test cascade / state / exports|
|frontend/src/pages/notifications/NotificationsPage.jsx|531|extract view, data and dialogs behind current exports|smaller review surface, no LOC target|medium, test cascade / state / exports|
|backend/src/features/batches/services/batches.service.js|526|isolate coherent operations with contract tests|smaller review surface, no LOC target|medium, test cascade / state / exports|
|frontend/src/shared/styles/legacy/performance-base.css|526|split by selector family|smaller review surface, no LOC target|medium, test cascade / state / exports|

### Files with no literal incoming import in scan

|Candidate|Upper bound lines if genuinely unused|Action and risk|
|---|---|---|
|frontend/src/app/AppShell/Header/ProfileDropdown.jsx|79|Check barrel exports, tests, documentation and lazy paths. Remove only after proof. Medium risk.|
|frontend/src/features/batches/components/BatchOverviewTab.jsx|127|Check barrel exports, tests, documentation and lazy paths. Remove only after proof. Medium risk.|
|frontend/src/layouts/ProtectedRoute.jsx|14|Check barrel exports, tests, documentation and lazy paths. Remove only after proof. Medium risk.|
|frontend/src/schemas/registration.schema.js|7|Check barrel exports, tests, documentation and lazy paths. Remove only after proof. Medium risk.|
|frontend/src/shared/api/admin.api.js|23|Check barrel exports, tests, documentation and lazy paths. Remove only after proof. Medium risk.|
|frontend/src/shared/api/auth.api.js|11|Check barrel exports, tests, documentation and lazy paths. Remove only after proof. Medium risk.|
|frontend/src/shared/api/catalog.api.js|5|Check barrel exports, tests, documentation and lazy paths. Remove only after proof. Medium risk.|
|frontend/src/stores/examStore.js|9|Check barrel exports, tests, documentation and lazy paths. Remove only after proof. Medium risk.|
|frontend/src/utils/trie.js|29|Check barrel exports, tests, documentation and lazy paths. Remove only after proof. Medium risk.|

## BFF-IELTS-CBT-1 · 58298 lines

|Area|Files|Lines|
|---|---|---|
|backend|257|19001|
|frontend|244|39248|
|root|1|49|

|Extension|Lines|
|---|---|
|.js|27539|
|.jsx|17807|
|.mjs|49|
|.css|12090|
|.sql|813|


## German measurements

* Temporary Vite output, 11.94 s build, 14.36 s with npm. JS 1,466.38 kB (418.59 gzip), CSS 270.68 kB (46.47 gzip). Chunk warning above 500 kB. No reference build requested. Cold load, CPU and real database latency UNVERIFIED.
* Temporary compiled JS literal scan matched all 104 index IDs. answers.json count 0, acceptedAnswers 8, correctOrder 4, answerKey 14. frontend/src/services/loadTest.js:1–5 imports index metadata. Lines 82–114 and 147–161 handle API bundles including staff previews. Key-related code does not establish inclusion of live keys. No proof of full absence. Test a unique synthetic key against student HTTP, cache and compiled assets. Preserve example display.
* Extra test run from temporary frontend, node --test with all discovered scripts/*.test.mjs and src/**/*.test.js files explicitly listed – **93 passed, 0 failed, 0 skipped**, 2.19 s. Default runs 25. Include all in CI.
* Python literal import scan of frontend JS, JSX and config found no @hookform/resolvers or react-hook-form imports. See frontend/package.json:1. Backend dependency names all matched. Check AGENTS.md form standards, dynamic usage and upcoming forms before dropping either. No measured bundle savings from unused declarations.

## Prioritized changes

Evidence | Change | Expected saving | Risk and check
---|---|---|---
Decoded equality, backend/src/features/scoring and frontend/src/utils objectiveRows.js (104), paperSlots.js (93), paperValidation.js (197) | One shared pure contract package or generated parity tests. Keep keys and grading authority private. answerText.js:8–22 differs by binding and comment | Up to 394 duplicate lines before adapters, no guaranteed byte reduction | High. Golden tests on all types plus student projection
frontend/src/shared/api/api.js:1–20 and apiClient.js:1–20 | Single auth/cache lifecycle behind both interfaces | One duplicate token and invalidation path | High. Compare headers, errors, logout and retry
frontend/src/pages/users/UsersPage.jsx:111–206 and library/LibraryPage.jsx:127–177 | Move filtering and paging together to server for large lists | Bound transfer to displayed page, counts separate | Medium. Keep combined filters and bulk selection stable
frontend/src/services/loadTest.js:4–24 | Scope blob URLs to attempt/user and revoke on disposal | Reclaim cached media after exam | High. Test replay, resume and account switch
frontend/src/app/App.jsx:1, bundle output above | Lazy-load staff tools, charts and reports, preload runner before timed admission | Smaller initial chunk, bytes UNVERIFIED | Medium. Test offline transitions and loading errors
backend/src/features/attempts/repositories/attempts.repository.js:606–647,685–717,807–825 | Profile correlated counts, ranking and ordered histories. Compare pre-aggregation and bounded windows | Potentially fewer repeated scans | High. Preserve role scope, ties and historical totals
backend/src/features/batches/repositories/batches.repository.js:29–81 | Compare plans for lower LIKE contains plus count and related subqueries. Consider trigram index only after measurement | Potential lower search latency, additional index storage | Medium. Verify locale and write cost
04 duplicate corpus and database/seedTests.js:10–39 | Separate immutable source and runtime versions, content-address media | Avoid unnecessary repeat copies | High. Retain rollback and all historic references

No production timing claims. On an isolated representative fixture capture EXPLAIN (ANALYZE, BUFFERS) for read-only statements, cold and warm p50/p95, returned IDs, row counts and network bytes for each role before and after. Empty DB results would not establish slow queries.
