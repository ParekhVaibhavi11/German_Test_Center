# 01 · Inventory

G = German_Test_Center. I = BFF-IELTS-CBT-1. Paths in this audit are relative to those roots. Evidence below is Python os.walk, JSON manifest extraction and environment name matching. Versions are declared ranges. Excludes installed packages, compiled output, locks, Git internals and nested content worktrees from code analysis.

Both use JavaScript modules, React for views, Vite for assets, Express for HTTP, pg for PostgreSQL, JWT for identity and Node test suites. See backend/src/app.js (G 21–65, I 41–102), backend/src/core/config/db.js (G 6), frontend/src/app/App.jsx:1 and manifests below. G database/migrations and I backend/db/migrations contain 18 and 28 SQL files respectively. Migration numbers need not equal counts. Node v22.19.0 and npm 10.9.3 on audit host.

## G

### package.json:1

|Entry|dependencies|
|---|---|
|express-rate-limit|^8.7.6|
|zod|^4.6.7|

|Entry|scripts|
|---|---|
|dev:backend|npm --workspace=backend run dev|
|dev:frontend|npm --workspace=frontend run dev|
|build:frontend|npm --workspace=frontend run build|
|test:frontend|npm --workspace=frontend run test|
|test:backend|npm --workspace=backend run test|
|test:migrations|npm --workspace=backend run test:migrations|
|seed-admin|npm --workspace=backend run seed-admin|
|migrate|npm --workspace=backend run migrate|
|seed-tests|npm --workspace=backend run seed-tests|

### backend/package.json:1

|Entry|dependencies|
|---|---|
|bcryptjs|^2.4.3|
|cors|^2.8.5|
|dotenv|^16.4.7|
|express|^4.21.2|
|express-rate-limit|^8.7.6|
|helmet|^8.0.0|
|jsonwebtoken|^9.0.2|
|multer|^1.4.5-lts.1|
|nodemailer|^6.9.16|
|pg|^8.13.1|
|xlsx|^0.18.5|
|zod|^4.6.7|

|Entry|scripts|
|---|---|
|dev|node --watch src/server.js|
|start|node src/start.js|
|test|node --test tests/*.test.js|
|migrate|node ../database/migrate.js|
|test:migrations|node ../database/verifyMigrations.js|
|seed-admin|node ../database/seedAdmin.js|
|seed-data|node ../database/seedData.js|
|seed-tests|node ../database/seedTests.js|

### frontend/package.json:1

|Entry|dependencies|
|---|---|
|@hookform/resolvers|^7.0.24|
|@tanstack/react-query|^5.108.9|
|@vitejs/plugin-react|4.3.4|
|axios|^1.22.0|
|lucide-react|^0.468.0|
|react|18.2.0|
|react-dom|18.2.0|
|react-hook-form|^7.94.0|
|react-router-dom|^7.18.8|
|recharts|^3.11.3|
|vite|5.4.11|
|zod|^4.6.7|
|zustand|^5.1.0|

|Entry|scripts|
|---|---|
|dev|vite --host 0.0.0.0|
|build|vite build|
|preview|vite preview --host 0.0.0.0|
|validate-test|node scripts/validate-test.mjs|
|test|node --test scripts/grading.test.mjs scripts/examFlow.test.mjs|
|lint|eslint src|
|format|prettier --write src|

Environment names from dotenv declarations, direct reads and Compose interpolation (includes test tools) – ADMIN_EMAIL, ADMIN_NAME, ADMIN_PASSWORD, API_BASE, APP_GID, APP_UID, CORNER, CORS_ORIGIN, DATABASE_URL, DB_HOST, DB_NAME, DB_PASSWORD, DB_PORT, DB_USER, JSON, JWT_EXPIRES_IN, JWT_EXPIRES_IN_STAFF, JWT_EXPIRES_IN_STUDENT, JWT_SECRET, MIGRATION_TEST_URL, MODULE_INFO, NODE_ENV, PORT, SMTP_FROM, SMTP_HOST, SMTP_PASS, SMTP_PORT, SMTP_SECURE, SMTP_USER, STORAGE_PREFIX, TESTS_ROOT

|Tree prefix|Purpose / children|
|---|---|
|backend|HTTP service · data, src, tests|
|backend/src|startup, infrastructure and business domains · core, features|
|backend/src/features|domain handlers|
|frontend|browser project · public, scripts, src, tests|
|frontend/src|UI, state and HTTP clients · app, components, constants, features, hooks, layouts, pages, schemas, services, shared, stores, utils|
|frontend/src/pages|route views|
|database|G schema and import · migrations|
|docs|specifications and history|

backend/src/features – admin, attempts, auth, batches, categories, library, notifications, scoring, sessions, student, teacher, users

frontend/src/pages – account, admin, analysis, auth, batches, exam, exam-results, library, notifications, practice, practice-history, practice-review, profile, reports, results, sessions, student, teacher, users

## I

### package.json:1

|Entry|devDependencies|
|---|---|
|@eslint/js|9.39.5|
|eslint|9.39.5|
|eslint-plugin-react|7.37.5|
|eslint-plugin-react-hooks|7.1.1|
|globals|17.15.0|
|prettier|3.10.2|

|Entry|scripts|
|---|---|
|test|npm --prefix backend run test:security && node --test backend/tests/integration/phase1_foundations.test.js && npm --prefix frontend test|
|dev|node -e "console.log('Run npm run dev separately in backend/ and frontend/.')"|
|lint|eslint backend frontend eslint.config.mjs|
|format:check|prettier --check .|

### backend/package.json:1

|Entry|dependencies|
|---|---|
|@aws-sdk/client-sesv2|^3.1191.0|
|bcryptjs|^2.4.3|
|cookie-parser|^1.4.7|
|cors|^2.8.5|
|dotenv|^16.3.1|
|express|^4.18.2|
|express-rate-limit|^8.5.2|
|helmet|^8.2.0|
|jsonwebtoken|^9.0.1|
|multer|^1.4.5-lts.1|
|nodemailer|^10.0.10|
|pg|^8.11.3|

|Entry|devDependencies|
|---|---|
|nodemon|^3.1.14|

|Entry|scripts|
|---|---|
|start|node src/start.js|
|dev|nodemon src/server.js|
|db:migrate|node db/migrate.js|
|db:seed|node scripts/db/seed-demo-data.js|
|db:test|node --test tests/integration/database.test.js|
|test:rbac|node --test tests/integration/rbac.test.js|
|test:library|node --test src/features/library/tests/library.test.js|
|test:sessions|node --test src/features/sessions/tests/sessions.test.js|
|test:attempts|node --test src/features/attempts/tests/attempts.test.js|
|test:load|node scripts/load/load_exam_simulation.js|
|test:security|node --test tests/integration/security.test.js src/features/scoring/tests/scoring.test.js tests/integration/lists.test.js tests/integration/rbac.test.js src/features/library/tests/library.test.js src/features/sessions/tests/sessions.test.js src/features/attempts/tests/attempts.test.js tests/integration/database.test.js src/features/notifications/tests/notifications.test.js src/features/notifications/tests/presence.test.js src/features/appearance/tests/appearance.test.js|
|db:verify-library|node scripts/library/verify-library.js|
|db:backup|node scripts/db/backup-db.js|
|db:restore|node scripts/db/restore-db.js|

### frontend/package.json:1

|Entry|dependencies|
|---|---|
|@vitejs/plugin-react|4.3.4|
|lucide-react|^0.468.0|
|react|18.2.0|
|react-dom|18.2.0|
|recharts|^3.9.2|
|vite|5.4.21|

|Entry|scripts|
|---|---|
|dev|vite --host 0.0.0.0|
|build|vite build|
|test:ui|node --test src/components/portals.test.js src/components/companion/companionMotion.test.js src/components/companion/companionFlights.test.js src/components/companion/companionMood.test.js src/components/companion/companionTips.test.js src/components/companion/companionTricks.test.js src/components/companion/companionActing.test.js src/pages/exam/tests/syncQueue.test.js src/pages/exam/tests/useLockdown.test.js src/utils/exportCsv.test.js src/utils/storage.test.js src/utils/liquidTransition.test.js|
|preview|vite preview --host 0.0.0.0|
|test|node --test src/components/portals.test.js src/components/companion/companionMotion.test.js src/components/companion/companionFlights.test.js src/components/companion/companionMood.test.js src/components/companion/companionTips.test.js src/components/companion/companionTricks.test.js src/components/companion/companionActing.test.js src/pages/exam/tests/syncQueue.test.js src/pages/exam/tests/useLockdown.test.js src/utils/exportCsv.test.js src/utils/storage.test.js src/utils/liquidTransition.test.js|

Environment names from dotenv declarations, direct reads and Compose interpolation (includes test tools) – ADMIN_EMAIL, ADMIN_NAME, ADMIN_PASSWORD, ADMIN_USERNAME, API_BASE_URL, APP_GID, APP_UID, AWS_REGION, BACKUP_DIR, BACKUP_RETENTION_DAYS, BASE_PATH, BATCHES_PATH, CLOSING_SECONDS, CORNER, CORRECTABLE_CONTENT_KEYS, DB_HOST, DB_IDLE_TX_TIMEOUT, DB_NAME, DB_PASSWORD, DB_POOL_MAX, DB_PORT, DB_STATEMENT_TIMEOUT, DB_USER, DEV, EMAIL_FROM, EMAIL_MAX_RETRIES, EMAIL_PASS, EMAIL_SERVICE, EMAIL_TIMEOUT_MS, EMAIL_USER, EXAM_SESSIONS_PATH, FRONTEND_ORIGINS, JSON, JWT_SECRET, JWT_SECRET_FALLBACK, LIBRARY_PATH, LIST_SCOPE, LIVE_SESSION, LOAD_TEST_PAPER_ID, LOG_FORMAT, LOG_LEVEL, METRICS_TOKEN, NODE_ENV, PARTICIPANT_SCOPE, PGOPTIONS, PORT, PRACTICE_KIND, REQUEST_TIMEOUT_MS, RESULT_SCOPE, SESSIONS_PATH, SESSION_STATES, SMTP_HOST, SMTP_PORT, SMTP_SECURE, STATE_SQL, STATUS_LABEL, STORAGE_DRIVER, TESTS_ROOT, TRUST_PROXY, USERS_PATH, VISIBLE_ATTEMPT, VITE_API_URL, VITE_DEV_BACKEND_URL, VITE_DEV_SERVER_HOST, VITE_DEV_SERVER_PORT

|Tree prefix|Purpose / children|
|---|---|
|backend|HTTP service · assets, config, db, middleware, routes, scripts, services, src|
|backend/src|startup, infrastructure and business domains · core, features|
|backend/src/features|domain handlers|
|frontend|browser project · public, src|
|frontend/src|UI, state and HTTP clients · app, components, hooks, pages, services, shared, utils|
|frontend/src/pages|route views|
|docs|specifications and history · backend|
|old doc|I archive|
|.claude|I tooling|

backend/src/features – analytics, appearance, attempts, auth, batches, health, library, notifications, results, scoring, sessions, users

frontend/src/pages – analysis, auth, batches, exam, exam-results, library, notifications, practice, practice-history, practice-review, profile, results, sessions, users

G backend/data/tests and frontend/tests each contain 104 config.json files. I IELTS-tests has 103. See 04 for formats, 05 for external boundaries. Dockerfiles and docker-compose.yml:1 describe packaging. ESLint checks source and Prettier formats it.

## Runtime and folder key

G frontend/Dockerfile:2,13 and backend/Dockerfile:1 use Node 22 Alpine and Nginx Alpine. I frontend/Dockerfile:2,20 and backend/Dockerfile:1 use Node 24 Alpine and Nginx Alpine. Both docker-compose.yml (G 57, I 66) specify PostgreSQL 15 Alpine. Local tests used PostgreSQL 18. Container and version parity UNVERIFIED.

Manifest entries above identify installed-intent tools. G Axios handles HTTP alongside fetch, TanStack Query caches server state, Zustand provides stores, Zod validates data, Multer accepts uploads and xlsx handles spreadsheets. React Hook Form and resolvers are declared but usage is unconfirmed (07). Both declare Lucide icons, Recharts charts, bcryptjs for password checks, jsonwebtoken for signed sessions, Helmet and rate limits for request controls, dotenv for settings and Nodemailer for SMTP. I additionally declares SESv2 and cookie-parser. See 05 for service boundaries.

Folder pattern | Role
---|---
backend/src/core/config, middleware, utils, errors, integrations | Settings, request checks, common helpers, exception classes and provider adapters where present
backend/src/features/{domain}/routes, controllers, services, repositories, validators or schemas | URL registration, HTTP translation, business rules, persistence and parsing. index.js exposes the domain.
backend/tests, frontend/scripts, feature tests | Integration, grading, package and presentation checks
I backend/config, middleware, routes, services | Check forwarding modules against src before copying. I backend/src/app.js:4–18 references several roots.
I backend/db, backend/scripts, IELTS-tests | Database changes, operational jobs and source papers
G database, frontend/tests, backend/data/tests | Migration and import jobs, source packages and runtime copies. See 04.
frontend/public, src/app, layouts, pages | Static files, application shell, shared layouts and screens
frontend/src/components, shared, services, utils | Reusable controls, client and CSS, data loading, pure helpers
frontend/src/features, constants, hooks, schemas, stores | G feature modules, fixed options, React behavior, form rules and shared state. I uses page-local folders for many equivalents.
docs, old doc, agent folders | Current and historical documentation and automation settings. See 08.
