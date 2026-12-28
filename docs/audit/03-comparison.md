# 03 · Feature decisions

Paths use backend/src/features, backend/src/app.js and frontend/src/pages unless specified. See 01 folder scan, 02 probes, 04 sample paths and 05 route index. P0 before release, P1 next, P2 maintenance, P3 optional. Counts are recursive type occurrences including metadata and backups. Zero denotes a renderer without a scanned occurrence. Keep on IELTS-only rows means leave it there. Shared labels such as form have different semantics.

|Area|IELTS|German|Gap|Action (add/fix/keep/remove)|Priority|Effort (S/M/L)|
|---|---|---|---|---|---|---|
|Auth|Cookie parser + CSRF, app.js:44–64|Bearer storage, 02|Session exposure and OTP log|fix|P0|M|
|Admin|users.routes.js:48 permanent deletion|admin.routes.js:55–87 approvals, XLSX import, categories|Protect attempt history, avoid copying deletion|keep|P1|M|
|Teacher|sessions and marking routes|teacher.routes.js:1, library.routes.js:30–45, grading|Confirm publication scope|fix|P1|M|
|Student|attempts.routes.js:38–49 draft saves|student.routes.js:1 and attempts.service.js:26–52|Recovery between receipts|add|P0|L|
|Exam|begin and answers routes:38–41|useCountdownTimer.js:3–28|Enforce server deadline|add|P0|L|
|Scores|scoring/utils and services, band conversion|scoring/paper.js:89, objectiveRows.js:21, manual writing and speaking|Different scales|keep|P0|M|
|Results|results/legacy/testResults.routes.js:1, marking.routes.js:1|examResultsApi.js:25–65|Avoid legacy duplicate APIs|keep|P1|M|
|Analysis|analytics.routes.js:1|attempts.routes.js:32–33|Query validation|fix|P0|S|
|Practice history|pages/practice-history and review draft|attempts.service.js:368–473 revision and reveal locks|Keep immutable original|keep|P0|M|
|Batches|batches.routes.js:1|admin.routes.js:69–80 courses, schedules, members|Level-aware assignment|keep|P1|M|
|Users|users.routes.js:1|UsersPage.jsx:111–116|Picker sees first page|fix|P1|S|
|Search|See I list routes in 05|Local + SQL, 02|Literal wildcard and Unicode semantics|fix|P1|M|
|UI|QuestionBlock.jsx:267–269 silently omits unknown blocks|QuestionBlock.jsx:15 alert, WritingExam.jsx:179 null fallback|Surface unknown writing tasks|fix|P1|S|
|API|app.js:66–82 deprecates v1 yet mounts both|app.js:48–63 dual prefix|Document canonical prefix|keep|P2|S|
|DB|backend/db/migrations|database/migrations/018_attempt_papers.sql:1|Preserve attempt snapshots|keep|P0|L|
|Validation|publish-all.js:20–39 records validation alongside publication|seedTests.js:56–69, 02 middleware|Require passing reports|fix|P0|M|
|Deployment|docker-compose.yml:1, backend/src/start.js:1|start.js:8–15|Migration and storage readiness|fix|P1|M|
|German course model|No equivalent established|PracticePage.jsx:46–70 A1/A2/B1, grammar and category filters|seedTests.js:42–48 only A1/A2|fix|P1|M|
|Notifications|notifications.routes.js:1|NotificationsPage.jsx:113–137 confirmations and sent items|Regression coverage|keep|P2|S|
|Appearance|appearance.routes.js:1|components/ThemeToggle.jsx:1|Institute-wide parity need UNVERIFIED|keep|P3|S|
|barChart|BarChartBlock ×0|—|IELTS specific, no port planned|keep|P3|S|
|choice|ChoiceQuestion ×2511|ChoiceQuestion ×1552|objective by q|keep|P1|S|
|conversationOrdering|—|ConversationOrderingQuestion ×6|position keys or correctOrder|keep|P1|S|
|crossword|—|CrosswordQuestion ×1|objective by q|keep|P1|S|
|diagram_completion|DiagramCompletionBlock ×1|—|IELTS specific, no port planned|keep|P3|S|
|dialogueWordBank|—|DialogueWordBankQuestion ×1|objective by q|keep|P1|S|
|email|—|WritingPart2 ×1|staff writing|keep|P1|S|
|exampleChoice|—|ChoiceQuestion ×113|display|keep|P1|S|
|exampleImageChoice|—|ImageChoiceQuestion ×10|display|keep|P1|S|
|exampleNoticeChoice|—|NoticeChoiceQuestion ×15|display|keep|P1|S|
|exampleSourceChoice|—|SourceChoiceQuestion ×15|display|keep|P1|S|
|exampleTextInput|—|TextInputQuestion ×32|display|keep|P1|S|
|figureLabel|FigureLabelBlock ×0|—|IELTS specific, no port planned|keep|P3|S|
|flowchart|FlowChart ×2|—|IELTS specific, no port planned|keep|P3|S|
|form|FormBlock ×2|WritingPart1 ×22|staff writing|keep|P1|S|
|grammar|—|module ×68|module metadata|keep|P1|S|
|hBarChart|HBarChartBlock ×0|—|IELTS specific, no port planned|keep|P3|S|
|headingList|HeadingList ×368|—|IELTS specific, no port planned|keep|P3|S|
|image|img ×75|—|IELTS specific, no port planned|keep|P3|S|
|imageChoice|—|ImageChoiceQuestion ×244|objective by q|keep|P1|S|
|imageDialogueRow|—|ImageDialogueRowQuestion ×1|objective by q|keep|P1|S|
|imageGridInputs|—|ImageGridInputsQuestion ×2|validator or fallback mismatch|fix|P0|M|
|imageOrderingDrop|—|ImageOrderingDropQuestion ×22|objective by q|keep|P1|S|
|instructionBlock|—|InstructionBlock ×272|display|keep|P1|S|
|labelList|LabelListQuestion ×34|—|IELTS specific, no port planned|keep|P3|S|
|legend|LegendBlock ×199|—|IELTS specific, no port planned|keep|P3|S|
|letter|—|WritingPart2 ×100|staff writing|keep|P1|S|
|listening|metadata or other flow ×104|module ×62|module metadata|keep|P1|S|
|map|metadata or other flow ×2|—|IELTS specific, no port planned|keep|P3|S|
|matching|MatchingQuestion ×0|MatchingQuestion ×8|objective by q|keep|P1|S|
|multiChoice|MultiChoiceBlock ×4|—|IELTS specific, no port planned|keep|P3|S|
|multiTextInput|—|MultiTextInputQuestion ×141|validator or fallback mismatch|fix|P0|M|
|note|div ×1726|—|IELTS specific, no port planned|keep|P3|S|
|noteCompletion|—|NoteCompletionQuestion ×5|objective by q|keep|P1|S|
|notes|NotesBlock ×116|—|IELTS specific, no port planned|keep|P3|S|
|notesList|NotesList ×14|—|IELTS specific, no port planned|keep|P3|S|
|noticeChoice|—|NoticeChoiceQuestion ×100|objective by q|keep|P1|S|
|reading|metadata or other flow ×104|module ×75|module metadata|keep|P1|S|
|reading-passages|metadata or other flow ×15|—|IELTS specific, no port planned|keep|P3|S|
|readingPassages|metadata or other flow ×4|—|IELTS specific, no port planned|keep|P3|S|
|sectionLabel|—|SectionLabel ×113|display|keep|P1|S|
|sentence|SentenceQuestion ×2113|—|IELTS specific, no port planned|keep|P3|S|
|sentenceGaps|—|SentenceGapsQuestion ×123|objective by q|keep|P1|S|
|sentenceNoInput|p ×22|—|IELTS specific, no port planned|keep|P3|S|
|sourceChoice|—|SourceChoiceQuestion ×100|objective by q|keep|P1|S|
|structuredWriting|—|StructuredWritingPart ×11|staff writing|keep|P1|S|
|summary|SummaryQuestion ×109|—|IELTS specific, no port planned|keep|P3|S|
|table|QuestionTable ×318|—|IELTS specific, no port planned|keep|P3|S|
|text|TextQuestion ×21|—|IELTS specific, no port planned|keep|P3|S|
|textInput|—|TextInputQuestion ×1131|objective by q|keep|P1|S|
|tfng|ChoiceQuestion ×0|—|IELTS specific, no port planned|keep|P3|S|
|wordSearch|—|WordSearchQuestion ×3|unique hits proportional|keep|P1|S|
|wordbox|WordboxBlock ×0|—|IELTS specific, no port planned|keep|P3|S|
|writing|metadata or other flow ×99|module ×80|module metadata|keep|P1|S|
|writingText|—|WritingPart2 via points ×1|validator or fallback mismatch|fix|P0|M|
|ynng|ChoiceQuestion ×0|—|IELTS specific, no port planned|keep|P3|S|
