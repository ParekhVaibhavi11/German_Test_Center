# Exam System — BFF German CBT

## Storage Model

UI work on 2026-12-26 adds temporary passage highlights/notes and question flags, themed timer/navigation surfaces and shared reset dialogs. Submitted answers, scoring, timers and attempt schemas are unchanged. Annotations/flags are local to the mounted view and are not restored after reload. Exam-flow tests remain 5/5. Listening, writing, recovery and full visual acceptance remain open in [Module 02](../../02_design_system.md).

Synthetic browser checks also verify reading answer selection, flagging, reset confirmation, theme switching/persistence and companion exclusion. Writing/form/structured-writing screens and the listening start overlay render in both themes. A synthetic writing PDF confirms a white print surface from dark mode. Live playback, saving, fullscreen and recovery remain unverified. Timeout messages use a nonblocking themed notice while the existing completion callback runs.
- **Hybrid:** Test metadata, validation state, and post-publish corrections live in PostgreSQL (`test_papers`, `question_corrections`). Full package JSON and media assets (images, audio) live on disk under `backend/data/tests/`.
- Asset streaming is served via `GET /api/library/:id/assets/*`.

## Test Lifecycle
1. Admin uploads ZIP package via `POST /api/admin/upload-test`.
2. Paper created in `draft` status.
3. Admin/Teacher validates (`POST /api/library/:id/validate`) and can edit modules/questions (`PUT /api/library/:id/questions/:module/:questionId`, `PUT /api/library/:id/sections/:module`).
4. Publish (`POST /api/library/:id/publish`), unpublish (`POST /api/library/:id/unpublish`), or archive (`POST /api/library/:id/archive`).
5. Post-publish fixes stored non-destructively in `question_corrections` (`PUT`/`DELETE /api/library/:id/corrections/:module/:questionId`).

## Supported Modules & Exam Flow
- Modules rendered via `HomePage` → `ObjectiveExam` (Listening, Reading, Grammar) and `WritingExam` (Writing Part 1 / Part 2 / Structured).
- Listening includes `ListeningStartOverlay`, `ReadingTimeBanner`, and `RestrictedAudioPlayer`.
- Countdown timer via `hooks/useCountdownTimer.js`.
- Fullscreen enforcement via `components/common/FullscreenLock.jsx` and `features/exam/hooks/useFullscreenEnforcement.js`.
- Client-side persistence currently handled via `services/attemptService.js` (`storageAdapter.js`).
- `features/exam/hooks/useExamFlow.js` coordinates selection and returns. `useExamAttempt` starts or resumes practice on selection and scheduled attempts on instruction confirmation. It also synchronizes warnings.
- **Known persistence risk.** `useExamSubmission` saves local completion before the server responds. A failed submission logs a warning and can still advance or show a result using local responses and available server details. A displayed result does not confirm persistence. Retry or blocking changes require separate approval.

## Question Types (`frontend/src/features/questions/components/`)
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
- Exact ZIP manifest schema documentation (validate against `backend/src/modules/library/packageUtils.js` when updating).
