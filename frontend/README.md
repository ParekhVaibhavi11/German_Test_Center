# German CBT Platform

A React and Vite computer-based testing platform for German A1 and A2 practice tests.

## Features

- Listening, Reading, Grammar & Vocabulary, and Writing modules
- Timed exams with automatic answer saving
- Multiple-choice, text, gap-fill, matching, ordering, and word-puzzle questions
- Automatic scoring and faculty review for written answers
- Printable HTML reports and downloadable text reports
- JSON-driven test content

## Requirements

- Node.js 22
- npm
- A modern browser

## Installation

```bash
npm install
```

## Run Locally

```bash
npm run dev
```

Open the URL shown by Vite, usually `http://localhost:5173`.

## Commands

```bash
npm run validate-test  # Validate all registered test packages
npm test               # Run grading and package tests
npm run build          # Create a production build
npm run preview        # Preview the production build
```

## Project Structure

See [architecture](../docs/ARCHITECTURE.md). The app entry is `src/app/App.jsx`
and configuration lives in `src/config.js`. Each page owns its API and UI under
`src/pages/`. Exam hooks and grading tests live in `src/pages/exam/`. The API
serves packages to `src/services/loadTest.js`. Use `scripts/validate-test.mjs` for
offline checks against the private source catalog.

## Adding a Test

1. Create `../German-tests/<test-id>/`.
2. Add `config.json`.
3. Add the required modules: `listening`, `reading`, `grammar`, and/or `writing`.
4. Each objective module needs `questions.json` and `answers.json`.
5. Each writing module needs `tasks.json`; `answers.json` is optional.
6. Add the test ID to `../German-tests/index.json`.
7. Run `npm run validate-test`.

Example package:

```text
../German-tests/Unit 13/
├── config.json
├── listening/
│   ├── questions.json
│   ├── answers.json
│   └── audio.mp3
├── reading/
│   ├── questions.json
│   └── answers.json
└── writing/
    ├── tasks.json
    └── answers.json
```

## Storage

Answers, writing drafts, student details, selected tests, and module completion status are saved in browser `localStorage`. Clearing browser site data removes these saved attempts.

## Troubleshooting

- Run `npm run validate-test` after changing test files.
- Confirm the folder name exactly matches the test ID in `../German-tests/index.json`.
- Save JSON files as UTF-8 without garbled characters.
- Check browser developer tools for missing assets or invalid JSON.
