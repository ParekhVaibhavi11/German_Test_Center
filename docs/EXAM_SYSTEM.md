# Exam System — BFF German CBT

## Review marks · Phase 7.3

The header uses stored module scores, falling back to complete server-awarded row marks. The initial revision copy has no ID and shows a dash until a saved revision exists. Edits do not change displayed marks until the server returns a scored revision. Change compares marks only when both maxima match. The objective total excludes manual Writing marks.

## Shared review layout · Phase 7.2

ObjectiveLayout and WritingWorkspace are presentation components used by both live runners and student review. Review uses the attempt paper and revision responses without starting timers or live draft saves. Writing reads the submitted writing.answers payload with a fallback for older direct responses. Read-only controls still allow scrolling and task navigation.

## Grammar and Writing display · Phase 6

Grammar word searches accept gridRows or grid. The renderer keeps each supplied letter in its original row and column. Writing retains all task responses in the module state while switching views. Forms and structured answers use part1, letters use task IDs in letters, and part2 mirrors the first letter in paper order. A legacy part2 draft is shown for the first letter when it is task one and no keyed drafts exist. The timer and submission apply to the whole module.

## Reading display · Phase 5

The passage width stays in the current runner across parts. Mobile links move focus and scroll without switching parts. Neither control changes exam data, drafts or marks.

## Listening display · Phase 4

Picture ordering anchors each palette number to the JSON item carrying that question number, either the source picture or its destination. Anchors remain available before assignment and after removal. Playback status reflects media loading, playback, errors and completion. Timing and answer serialization are unchanged.

## Phase 3 display state

Part navigation uses the existing block slot parser to exclude examples and count unique question IDs. Progress indicates a response has been started, including a partially filled multi-input answer. It has no grading effect. The browser draft status is separate from the server submission receipt.

## Manual worksheet responses · 2026-12-29

The [Phase 1 worksheets](PHASE_1_WORKSHEETS.md) use structuredWriting tasks with autoEvaluate disabled. Each item retains its original number in part1. Staff assign a score to each task using its marks. Grammar excludes these IDs. Existing Grammar time stays fixed and Writing gains one minute per transferred response with a minimum of five additional minutes per affected paper.

## Module 5 · Server authority

A private JSON snapshot fixes the module sequence, questions, keys and corrections for each attempt. The last required receipt triggers pending_review. Staff assess writing separately. Media references remain links to current files.

Students may review their own submitted practice and scheduled attempts immediately, including automatic submissions and attempts awaiting manual grading. The session end time and other assignments for the same paper do not restrict review. Each objective solution requires an explicit reveal for that attempt. Original results survive revisions. Historical attempts without snapshots retain their stored totals but cannot be revised. Active attempts bind on resume.

## Module 4 paper contract - 2026-12-28

Check config.paperId against the permanent paper_uid when present. A versioned
catalog row keeps that UID. Older packages use config.testId or config.id.
For explicit worksheet publication use --publish --include-worksheets with
scripts/db/seedTests.js from the backend directory and specify --source data/tests
to publish the installed packages. Without the worksheet flag new worksheets stay drafts.
Preserve legacy id values for existing content. Config durations must agree with
module durationMinutes. The existing runner minutes were retained in 22 reconciliations.
Only declared modules count. An undeclared empty grammar folder is a placeholder.

Shared modules under shared/ define normalization, slot enumeration and validation.
The frontend scripts and server both check nested questions, supported types,
duplicate slots, selectable options and answer coverage. Explicit examples are
excluded from grading. Structured writing can require manual review. Unknown
question types show a content error. Publishing fails on unresolved empty keys.
Manual scoring for open grammar responses still requires a rubric and implementation.

## Module 3 scheduled lifecycle - 2026-12-28

Admission locks the approved student row and checks membership and session eligibility
inside a transaction. The existing inclusive start/end window applies to new and resumed
attempts. Historical duplicate scheduled records block entry for staff review.

The runner follows configured section order and resumes the first unsubmitted section.
Scheduled writing no longer forces finality. The server locks the attempt for each save
and returns an existing receipt on identical retries. Completion requires matching
identity, status, submitted module and answers. Draft storage remains local and the
server deadlines and autosave remain open.

## Storage Model

UI work on 2026-12-26 adds temporary passage highlights/notes and question flags, themed timer/navigation surfaces and shared reset dialogs. Submitted answers, scoring, timers and attempt schemas are unchanged. Annotations/flags are local to the mounted view and are not restored after reload. Exam-flow tests remain 5/5. Listening, writing, recovery and full visual acceptance remain open in [Module 02](../../02_design_system.md).

Synthetic browser checks also verify reading answer selection, flagging, reset confirmation, theme switching/persistence and companion exclusion. Writing/form/structured-writing screens and the listening start overlay render in both themes. A synthetic writing PDF confirms a white print surface from dark mode. Live playback, saving, fullscreen and recovery remain unverified. Timeout messages use a nonblocking themed notice while the existing completion callback runs.
- **Hybrid:** Test metadata, validation state, and post-publish corrections live in PostgreSQL (`test_papers`, `question_corrections`). Full package JSON and media assets (images, audio) live on disk under `backend/data/tests/`.
- Asset streaming is served via `GET /api/library/:id/assets/*`.

## Test Lifecycle
1. Admin uploads ZIP package via `POST /api/admin/upload-test`.
2. Paper created in `draft` status.
3. Admin/Teacher validates (`POST /api/library/:id/validate`) and can edit modules/questions (`PUT /api/library/:id/questions/:module/:questionId`, `PUT /api/library/:id/sections/:module`).
4. Publish from `draft` or `archived` (`POST /api/library/:id/publish`), unpublish to `draft` (`POST /api/library/:id/unpublish`), archive (`POST /api/library/:id/archive`), unarchive to `draft` (`POST /api/library/:id/unarchive`), or permanently delete `draft`/`archived` papers with no exam history (`DELETE /api/library/:id`, admin only).
5. Post-publish fixes stored non-destructively in `question_corrections` (`PUT`/`DELETE /api/library/:id/corrections/:module/:questionId`).

## Supported Modules & Exam Flow
- Modules rendered via `HomePage` → `ObjectiveExam` (Listening, Reading, Grammar) and `WritingExam` (Writing Part 1 / Part 2 / Structured).
- Listening includes `ListeningStartOverlay`, `ReadingTimeBanner`, and `RestrictedAudioPlayer`.
- Countdown timer via `hooks/useCountdownTimer.js`.
- Fullscreen enforcement via `components/common/FullscreenLock.jsx` and `pages/exam/hooks/useFullscreenEnforcement.js`.
- Client-side persistence currently handled via `services/attemptService.js` (`storageAdapter.js`).
- `pages/exam/hooks/useExamFlow.js` coordinates selection and returns. `useExamAttempt` starts or resumes practice on selection and scheduled attempts on instruction confirmation. It also synchronizes warnings.
- The runner waits for a matching server receipt before advancing. Failed saves retain answers for retry.

## Question Types (`frontend/src/pages/exam/components/questions/`)
Registered in `questionRegistry.js` and rendered by `QuestionBlock.jsx`:
- `ChoiceQuestion`
- `ConversationOrderingQuestion`
- `CrosswordQuestion`
- `DialogueWordBankQuestion`
- `ImageChoiceQuestion`
- `ImageDialogueRowQuestion`
- `ImageGridInputsQuestion`
- `ImageOrderingDropQuestion`
- `InstructionBlock`
- `MatchingQuestion`
- `MultiTextInputQuestion`
- `NoteCompletionQuestion`
- `NoticeChoiceQuestion`
- `SectionLabel`
- `SentenceGapsQuestion`
- `SourceChoiceQuestion`
- `TextInputQuestion`
- `WordSearchQuestion`

## Pending Exam System Specifications
- Server-side attempt submission, answer auto-save, and result release APIs.
- Writing evaluation workflow & rubric scoring.
- Exact ZIP manifest schema documentation (validate against `backend/src/features/library/services/packageUtils.js` when updating).
