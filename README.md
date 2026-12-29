# BFF German CBT Platform

Computer-Based Testing (CBT) platform for **Bright Future Foundation (BFF)** built on the PERN stack (PostgreSQL, Express, React, Node.js) using JavaScript (ESM).

## Project Structure

- `frontend/` — React 18 + Vite 5 client (`lucide-react` icons, modular CSS)
- `backend/` — Express 4 + PostgreSQL (`pg`, raw SQL migrations, JWT auth, Nodemailer OTP, Multer uploads)
- `docs/` — Canonical project specifications (see `AGENTS.md`)

## Prerequisites

- Node.js 22 (verification used 22.19.0) and npm with workspace support
- PostgreSQL

## Setup & Installation

### Backend

Install once from the project root with `npm ci`. The root `package-lock.json` is
the authoritative lock for both workspaces. Use `npm.cmd` in PowerShell if local
execution policy blocks `npm.ps1`. Do not create separate workspace lockfiles.
Private packages stay outside Git and the frontend bundle. Provision the authorized
catalog at `German-tests/index.json` with its package directories for grading tests,
validation and seeding. The API stores uploaded and imported packages under
`backend/data/tests/` by default. Preserve this directory across deployments.

From the root, run `npm run validate-test` and `npm run seed-tests -- --dry-run`
after migrating. Check the report for failed entries before importing. Use
`npm run seed-tests -- --source <absolute-path> --dry-run` for another catalog.
Compose mounts the source read-only at `/app/German-tests` and live storage at
`/tests`. For a running stack use `docker compose exec backend npm run seed-tests -- --dry-run`.

Run `npm test`, `npm run lint` and `npm run build:frontend` from the root.
On Windows, if esbuild cannot remove temporary files, point TEMP and TMP to a
writable local directory for the build. See [project layout](docs/ARCHITECTURE.md).

Run `npm run migrate` before deploying both services. Remove old static paper assets from hosting.

```bash
cd backend
cp .env.example .env
# Configure DATABASE_URL, JWT_SECRET, CORS_ORIGIN, SMTP_* in .env
npm run migrate
npm run dev
```

Available backend scripts (`backend/package.json`):
- `npm run dev` — Start server with `node --watch src/server.js`
- `npm start` — Start production server
- `npm run migrate` — Apply pending SQL files in `backend/db/migrations/` on the configured database
- `npm run seed-tests` — Seed test packages from disk
- `npm run seed-admin` — Supply ADMIN_EMAIL, ADMIN_NAME and ADMIN_PASSWORD (12+ characters) in the process environment. Creates an approved administrator only when the email is absent. Existing accounts are unchanged.
- `npm run seed-data` — Destructive demo reset with shared fixture credentials. Never use for setup or on an existing database.
- `npm run test:migrations` — Set MIGRATION_TEST_URL to a disposable PostgreSQL server with CREATE DATABASE permission. Creates and drops a unique test database, verifies concurrent/repeated migration, retained rows, rollback/retry and admin setup.

Run backend commands from `backend/` so dotenv loads `backend/.env`, or supply
environment variables explicitly. Normal migration never runs seed-data.
`seed-tests` copies packages and updates catalog metadata. Use only after reviewing
the source content and destination database. It is not required to start the server.

### Frontend

```bash
cd frontend
npm run dev
```

Available frontend scripts (`frontend/package.json`):
- `npm run dev` — Start Vite dev server
- `npm run build` — Production build
- `npm run preview` — Preview production build
- `npm run validate-test` — Validate test package structure
- `npm test` runs the page and shared suites, including the grading and presentation tests.

## Documentation

See `AGENTS.md` for the documentation map and rules.
