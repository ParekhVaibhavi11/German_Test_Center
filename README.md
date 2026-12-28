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
Private test papers are excluded from Git. Provision the authorized
`frontend/tests/index.json` catalog for builds and `backend/data/tests/` for the API.
Full frontend paper copies are used only by offline validation scripts.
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
- `npm run migrate` — Run `database/migrations/001` through `016` on the configured database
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
- `npm test` — Run restored grading and exam-flow tests. Current content baseline has eight grading failures; do not treat a nonzero exit as a successful release check.

The six restored frontend scripts come from commit `c85be38^`. Optional directory
presentation tests run with `node --test scripts/libraryPresentation.test.mjs
scripts/performancePresentation.test.mjs`. Validation currently reports 1,529
diagnostics. Package and grading corrections are tracked in Modules 4 and 5.

## Documentation

See `AGENTS.md` for the documentation map and rules.
