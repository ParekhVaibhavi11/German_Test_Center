# How the German test center works

The browser shows the exam. The server decides who can open it and how objective answers score. PostgreSQL stores people, permissions, the catalog and attempts. The paper files hold the exercises and their media. Recovering the system requires both database and file backups.

## What each part does

Part | In everyday terms | Where to look
---|---|---
React, Vite and CSS | Build the browser screens, forms, graphs and exam controls | frontend/src/app/App.jsx:1 and frontend/package.json:1
HTTP API | The browser asks the Node and Express server to do a particular job, such as starting a paper | backend/src/app.js:48–65 and 05
Login and permissions | bcrypt checks passwords. A signed JWT identifies the account on later requests. The server looks up the account again and checks approval and roles | backend/src/features/auth/services/auth.service.js:48–58,220–245 and backend/src/core/middleware/authMiddleware.js:11–42
PostgreSQL and pg | The service uses SQL to load records. A transaction groups related changes so they can succeed or fail together | backend/src/core/config/db.js:6 and backend/src/features/attempts/services/attempts.service.js:26–62
Content | Each folder has instructions, ordered sections, questions, answer keys and optional media. A database catalog makes papers searchable and connects them to assignments | database/seedTests.js:24–69 and 04
Deployment | Vite builds browser files. Nginx serves them and forwards API requests. Node checks storage and runs database changes on startup | frontend/Dockerfile:5–14, frontend/nginx.conf:23–42 and backend/src/start.js:8–15

A request normally passes through a route (address and permissions), controller (read input and send a response), service (business rule) and repository (SQL). Some older controllers talk directly to the database, for example backend/src/features/library/controllers/library.controller.js:364–371. The frontend uses both fetch and Axios wrappers. See 07 for why those need consistent behavior.

## Who does what

* An administrator approves accounts, manages roles, imports people, sets up batches and courses, and manages categories and papers. See admin/routes/admin.routes.js:55–87 under backend/src/features.
* A teacher works with students, sessions and marking. Library routes also let teachers change papers and keys. Confirm whether this is intended across the whole institute. See teacher/routes/teacher.routes.js:1, sessions/routes/sessions.routes.js:16–59 and library/routes/library.routes.js:30–46.
* A student can practice eligible content or enter an assigned session. A practice attempt may target one module. An exam requires a session. Admission checks assignment and opening times. See attempts/schemas/attempts.schema.js:7–16 and attempts/services/attempts.service.js:26–62.

The signup screen requests a one-time code and completes registration. Approved teachers and admins face an extra verification step at login. Other accounts may receive a token before approval. Protected routes separately enforce approval. See frontend/src/pages/auth/api/authApi.js:3–26 and the login sources above.

## Follow A1 Full Test 1

This example follows code and files, without seeding a database or using a real student.

1. **Prepare the test.** frontend/tests/index.json lists the folder. Its config.json:1 declares listening, reading and writing in that order. Other German tests can include grammar. database/seedTests.js:34–69 would turn the folder name into a1-full-test-1, copy it, calculate a package hash and upsert the catalog. A successful insert alone does not show that a student can finish it.
2. **Assign it.** A staff member schedules the catalog paper for a batch. The student sees assigned sessions through /api/sessions/student/assigned. See 05 and frontend/src/shared/api/sessions.api.js:17–28.
3. **Start it.** The browser sends mode, paper ID and session ID to /api/attempts/start. The server checks the session and existing attempts. It stores a private copy of the paper and then-current corrections for scoring. Later edits should not change that score. Media links can still refer to mutable files. See attempts.service.js:10–52 and database/migrations/018_attempt_papers.sql:1.
4. **Display it.** frontend/src/services/loadTest.js:146–161 asks for the attempt paper. The server removes private grading fields. In frontend/src/pages/exam/components/questions/QuestionBlock.jsx:14–17, a block’s type selects a component. A choice shows options. A textInput shows a text field. The q value identifies the response. Writing uses a separate task selector in components/writing/WritingExam.jsx:138–179. See 04 for every observed type.
5. **Submit it.** The student sends the module name and responses. The server checks ownership, sequence and earlier submissions. It calculates marks from the frozen key and returns a receipt. Writing waits for staff. See attempts.service.js:70–114. A browser countdown is not sufficient to enforce deadlines. See 02.
6. **Review it.** The last required receipt sets pending_review. Staff can assess writing and record speaking where applicable. The results screens use session and attempt data. Analysis groups outcomes. Practice history keeps repeat attempts and separates revised answers from the original. Solutions are subject to release checks. See attempts.service.js:162–268,320–473 and frontend/src/pages/exam-results/api/examResultsApi.js:25–65.

## What the owner should check before release

A paper must open, render, play and score correctly for its assigned level. In the local full-paper check, 74 of 104 passed before database corrections. The remaining 30 need investigation. First address the two missing validator types, then recheck the keys. See 04. Preserve German spelling rules in marking even if search becomes more forgiving.

For deployment, rehearse restore of both storage systems, confirm migrations on an isolated copy, verify role journeys and monitor health and error logs without recording codes or tokens. The audit verified local startup and automated tests. Live operations and browser acceptance remain UNVERIFIED. Start with PLAN.md.
