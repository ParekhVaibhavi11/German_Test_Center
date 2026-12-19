# BFF German CBT Platform

Computer-Based Testing (CBT) platform for **Bright Future Foundation (BFF)** built on the PERN stack (PostgreSQL, Express, React, Node.js) using JavaScript (ESM).

## Project Structure

- `frontend/` — React 18 + Vite 5 client (`lucide-react` icons, modular CSS)
- `backend/` — Express 4 + PostgreSQL (`pg`, raw SQL migrations, JWT auth, Nodemailer OTP, Multer uploads)
- `docs/` — Canonical project specifications (see `AGENTS.md`)

## Prerequisites

- Node.js (with ESM support)
- PostgreSQL

## Setup & Installation

### Backend

```bash
cd backend
npm install
cp .env.example .env
# Configure DATABASE_URL, JWT_SECRET, CORS_ORIGIN, SMTP_* in .env
npm run migrate
npm run dev
```

Available backend scripts (`backend/package.json`):
- `npm run dev` — Start server with `node --watch src/server.js`
- `npm start` — Start production server
- `npm run migrate` — Run SQL migrations in `src/db/migrations/`
- `npm run seed-tests` — Seed test packages from disk
- `npm run seed-admin` / `npm run seed-data` — Referenced in `package.json` (verify scripts exist before running)

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Available frontend scripts (`frontend/package.json`):
- `npm run dev` — Start Vite dev server
- `npm run build` — Production build
- `npm run preview` — Preview production build
- `npm run validate-test` — Validate test package structure
- `npm test` — Run grading tests (`node --test scripts/grading.test.mjs`)

## Documentation

See `AGENTS.md` for the documentation map and rules.
