# 04 · Content audit and seed design

Python JSON traversal, excluding .kilo worktrees. Counts include backups and nested metadata. Each row gives one inspected sample, intersection of observed fields and remaining optional keys. These are inferred shapes, not a formal schema. Type is a string. Validate arrays, scalar kinds and nested structures before import. Samples relative to G frontend/tests or I IELTS-tests. Counts below use file existence only for media.

## German_Test_Center/frontend/tests

104 configs, 0 JSON parse failures. Repeated config.id groups (including missing) – {}

|type|n|Common fields (sample containers)|Other fields|Renderer|Scoring|Sample|
|---|---|---|---|---|---|---|
|choice|1552|options{}, prompt, q, type|context, contextRef, maxMarks|ChoiceQuestion|objective by q|A1 Full Test 1/listening/questions.json:124|
|conversationOrdering|6|items[], type|audio, columns, id, maxMarks, prompt, q, scoringMode, title|ConversationOrderingQuestion|position keys or correctOrder|A1 Worksheet 6/grammar/questions.json:527|
|crossword|1|columns, entries[], prompt, rows, type|—|CrosswordQuestion|objective by q|Regular 4/grammar/questions.json:18|
|dialogueWordBank|1|lines[], type, wordBank[]|—|DialogueWordBankQuestion|objective by q|A1-unit 1/listening/questions.json:129|
|email|1|closingInstruction, id, instruction, manualReview, marks, minimumWords, points[], title, type|—|WritingPart2|staff writing|Fastrack 3/writing/tasks.json:13|
|exampleChoice|113|options{}, prompt, type|answer|ChoiceQuestion|display|A1 Full Test 1/listening/questions.json:19|
|exampleImageChoice|10|answer, options{}, prompt, type|—|ImageChoiceQuestion|display|A1 Full Test 10/listening/questions.json:19|
|exampleNoticeChoice|15|answer, location, notice, noticeTitle, prompt, type|—|NoticeChoiceQuestion|display|A1 Full Test 1/reading/questions.json:197|
|exampleSourceChoice|15|answer, prompt, sources{}, type|—|SourceChoiceQuestion|display|A1 Full Test 1/reading/questions.json:99|
|exampleTextInput|32|answer, type|prompt|TextInputQuestion|display|A2-unit 1/grammar/questions.json:18|
|form|22|formTitle, id, instruction, rows[], title, type|marks, prefilled|WritingPart1|staff writing|A1 Full Test 1/writing/tasks.json:12|
|grammar|68|durationMinutes, id, schemaVersion, sections[], subtitle, title, type|intro, maxMarks|other / metadata|container|A1 Worksheet 1/grammar/questions.json:4|
|imageChoice|244|options{}, prompt, q, type|—|ImageChoiceQuestion|objective by q|A1 Full Test 1/listening/questions.json:29|
|imageDialogueRow|1|id, rows[], type|—|ImageDialogueRowQuestion|objective by q|A1-unit 2/listening/questions.json:78|
|imageGridInputs|2|id, items[], type|columns, example|ImageGridInputsQuestion|blocked by validator|A1-unit 2/listening/questions.json:125|
|imageOrderingDrop|22|id, images[], instruction, slots[], title, type|columns, example, poolTitle, slotColumns, slotsTitle|ImageOrderingDropQuestion|objective by q|A1-unit 11/listening/questions.json:21|
|instructionBlock|272|type|content, guidance, text|InstructionBlock|display|A1 Worksheet 1/grammar/questions.json:15|
|letter|100|id, instruction, title, type|closingInstruction, context, manualReview, marks, points, rubric, sourceEmail, sourceLimitation|WritingPart2|staff writing|A1 Full Test 1/writing/tasks.json:67|
|listening|62|durationMinutes, id, intro, schemaVersion, sections[], subtitle, title, type|audio, audioMode, description, maxMarks, sourceNote|other / metadata|container|A1 Full Test 1/listening/questions.json:4|
|matching|8|leftItems[], rightItems[], title, type|example, maxMarks|MatchingQuestion|objective by q|A2 Regular 4/listening/questions.json:146|
|multiTextInput|141|fields[], prompt, q, type|answerJoiner, inputMode|MultiTextInputQuestion|blocked by validator|A1 Worksheet 1/grammar/questions.json:485|
|noteCompletion|5|maxMarks, prompt, q, type|allowNoInformation|NoteCompletionQuestion|objective by q|A2 Regular 2/listening/questions.json:21|
|noticeChoice|100|location, notice, noticeTitle, prompt, q, type|—|NoticeChoiceQuestion|objective by q|A1 Full Test 1/reading/questions.json:205|
|reading|75|durationMinutes, id, intro, schemaVersion, sections[], subtitle, title, type|description, maxMarks|other / metadata|container|A1 Full Test 1/reading/questions.json:4|
|sectionLabel|113|text, type|—|SectionLabel|display|A1 Full Test 1/reading/questions.json:38|
|sentenceGaps|123|sentences[], type|cardTitle, instructionBanner|SentenceGapsQuestion|objective by q|A1 Worksheet 1/grammar/questions.json:19|
|sourceChoice|100|prompt, q, sources{}, type|—|SourceChoiceQuestion|objective by q|A1 Full Test 1/reading/questions.json:114|
|structuredWriting|11|id, instruction, items[], title, type|autoEvaluate, closingInstruction, example, marks|StructuredWritingPart|staff writing|A1-unit 11/writing/tasks.json:29|
|textInput|1131|q, type|inputMode, placeholder, prompt|TextInputQuestion|objective by q|A1 Worksheet 1/grammar/questions.json:439|
|wordSearch|3|answerSlots, prompt, q, type|acceptedAnswers, caseInsensitive, disallowDuplicateCredit, grid, gridRows, maxMarks, pointsPerUniqueCorrectWord, scoringMode|WordSearchQuestion|unique hits proportional|A2 Worksheet 2/grammar/questions.json:116|
|writing|80|durationMinutes, id, intro, schemaVersion, subtitle, tasks[], title, type|description, maxMarks, rubric|other / metadata|container|A1 Full Test 1/writing/tasks.json:4|
|writingText|1|id, instruction, manualReview, marks, points[], scoringNote, sourceMarksPrinted, title, type|—|WritingPart2 via points|staff writing|A2 Regular 3/writing/tasks.json:63|

Dispatcher entries absent from corpus – none. No deletion implied.

Media scan (audio, src, image, additionalImage) – 1160 local references, 0 external/inline skipped, 2 unresolved using root, package and file-relative paths. Runtime rewrite, HTTP access, case-sensitive deployment and playback UNVERIFIED. Unresolved candidates by JSON file below.

|File|Count|First unresolved basename|
|---|---|---|
|Regular 3/config.json|1|audio.mpeg.|
|Regular 4/config.json|1|audio.mpeg.|

## BFF-IELTS-CBT-1/IELTS-tests

103 configs, 0 JSON parse failures. Repeated config.id groups (including missing) – {'test2207': 2, 'test3135': 2, 'test3144': 2}

|type|n|Common fields (sample containers)|Other fields|Renderer|Scoring|Sample|
|---|---|---|---|---|---|---|
|choice|2511|options{}, q, type|prompt|ChoiceQuestion|I objective by keyed slot|IELTSFever Test 4/listening/questions.json:164|
|diagram_completion|1|instruction, maxWords, q[], questions[], type|—|DiagramCompletionBlock|I objective by keyed slot|cambridge-8/test-1/reading/questions.json:105|
|flowchart|2|title, type|stages, steps|FlowChart|I objective by keyed slot|IELTSFever Test 5/listening/questions.json:331|
|form|2|rows[], title, type|example|FormBlock|I objective by keyed slot|Test307/listening/questions.json:20|
|headingList|368|items{}, type|centered, columns, title|HeadingList|display / UNVERIFIED|IELTSFever Test 4/listening/questions.json:295|
|image|75|src, type|alt|img|display / UNVERIFIED|Test100/listening/questions.json:171|
|labelList|34|items[], type|example, labelFirst, title|LabelListQuestion|I objective by keyed slot|Test7014/listening/questions.json:183|
|legend|199|items[], type|intro|LegendBlock|display / UNVERIFIED|IELTSFever Test 4/reading/questions.json:17|
|listening|104|durationMinutes, id, schemaVersion, sections[], subtitle, title, type|audio|other / metadata|container|IELTSFever Test 4/listening/questions.json:4|
|map|2|alt, caption, enabled, endQuestion, image, startQuestion, type|—|other / metadata|display / UNVERIFIED|Test1307/listening/questions.json:285|
|multiChoice|4|options[], prompt, q, selectCount, type|—|MultiChoiceBlock|I objective by keyed slot|cambridge-3/test-1/listening/questions.json:208|
|note|1726|text, type|—|div|I objective by keyed slot|IELTSFever Test 4/listening/questions.json:13|
|notes|116|items[], type|boxed, colored, subtitle, title, underlineHeadings, underlineTitle|NotesBlock|I objective by keyed slot|Test100/listening/questions.json:372|
|notesList|14|groups[], type|plain, title|NotesList|I objective by keyed slot|IELTSFever Test 4/listening/questions.json:214|
|reading|104|durationMinutes, id, schemaVersion, sections[], subtitle, title, type|—|other / metadata|container|IELTSFever Test 4/reading/questions.json:4|
|reading-passages|15|id, schemaVersion, sections[], title, type|—|other / metadata|container|IELTSFever Test 4/reading/passages.json:4|
|readingPassages|4|id, schemaVersion, sections[], title, type|—|other / metadata|container|cambridge-8/test-1/reading/passages.json:4|
|sentence|2113|q, type|after, before, options, title|SentenceQuestion|I objective by keyed slot|IELTSFever Test 4/listening/questions.json:308|
|sentenceNoInput|22|text, type|—|p|display / UNVERIFIED|Test5014/listening/questions.json:173|
|summary|109|type|paragraphs, parts, title|SummaryQuestion|I objective by keyed slot|Test1307/reading/questions.json:162|
|table|318|rows[], type|columns, title, titleRow|QuestionTable|I objective by keyed slot|IELTSFever Test 4/listening/questions.json:17|
|text|21|prompt, q, type|—|TextQuestion|display / UNVERIFIED|Test1007/listening/questions.json:269|
|writing|99|durationMinutes, id, schemaVersion, tasks[], title, type|subtitle|other / metadata|container|IELTSFever Test 4/writing/tasks.json:4|

Dispatcher entries absent from corpus – barChart, figureLabel, hBarChart, matching, tfng, wordbox, ynng. No deletion implied.

Media scan (audio, src, image, additionalImage) – 288 local references, 0 external/inline skipped, 0 unresolved using root, package and file-relative paths. Runtime rewrite, HTTP access, case-sensitive deployment and playback UNVERIFIED. Unresolved candidates by JSON file below.

## German admission test

Compared decoded JSON by relative path. Source 653, runtime tree 653, differing shared files 11, unmatched paths 0. Index 104, distinct IDs 104, distinct seed slugs 104. Config levels A1 ×48 and A2 ×56.

Temporary Node copy, TESTS_ROOT pointed at copied source. Called readPaperBundle then preparePaper without DB corrections for each index folder, full sequence. **74 passed, 30 rejected.** This differs from docs/DEVELOPMENT_STATUS.md:7. Live availability and single-module outcomes UNVERIFIED. Diagnostic counts from answerKeyProblems on declared modules. Empty keys can fail even with no structural problems. Multiple issues may share one cause, especially orphan keys following an unsupported block. Never infer missing answers.

|Index folder|Module|Issues|Duplicate q|Unsupported|Missing key|Key count|
|---|---|---|---|---|---|---|
|A1-unit 2|listening|5|0|1|0|20|
|A2-unit 10|grammar|9|0|1|0|34|
|Regular 4|grammar|4|0|2|0|25|
|Regular 6|grammar|6|0|3|0|10|
|A2 Regular 3|grammar|12|0|6|0|11|
|A2 Regular 3|writing|4|0|0|0|4|
|A2 Regular 4|writing|5|0|0|0|5|
|A1 Worksheet 1|grammar|12|0|6|0|78|
|A1 Worksheet 2|grammar|2|0|1|0|45|
|A1 Worksheet 3|grammar|10|0|5|0|34|
|A1 Worksheet 4|grammar|18|0|6|0|66|
|A1 Worksheet 6|grammar|28|0|7|0|59|
|A1 Worksheet 9|grammar|5|0|0|0|40|
|A1 Worksheet 10|grammar|24|0|12|0|67|
|A2 Worksheet 1|grammar|22|0|10|0|64|
|A2 Worksheet 2|grammar|9|0|3|0|58|
|A2 Worksheet 3|grammar|27|0|4|0|58|
|A2 Worksheet 4|grammar|10|0|0|0|57|
|A2 Worksheet 5|grammar|12|0|6|0|52|
|A2 Worksheet 6|grammar|2|0|0|0|36|
|A2 Worksheet 7|grammar|1|0|0|0|42|
|A2 Worksheet 9|grammar|5|0|0|0|30|
|A2 Worksheet 10|grammar|18|0|9|0|44|
|A2 Worksheet 12|grammar|5|0|0|0|85|
|A2 Worksheet 13|grammar|1|0|0|0|44|
|A2 Worksheet 14|grammar|40|0|18|0|83|
|A2 Worksheet 15|grammar|5|0|0|0|34|
|A2 Worksheet 16|grammar|2|0|0|0|77|
|A2 Worksheet 17|grammar|33|0|6|0|64|
|A2 Worksheet 18|grammar|32|0|12|0|90|
|A2 Worksheet 20|grammar|50|0|25|0|53|


The same admission probe on separately copied backend/data/tests JSON also rejected 30. Source diagnostics found 20 rejected packages with unsupported blocks and zero duplicate q reports among failures. Duplicate IDs inside unsupported structures remain UNVERIFIED. Decoded text differences are A2 Full Test 2 (config, listening and reading questions), A2-unit 2 and A2-unit 3 (config and grammar questions), Regular 1 (config, listening and reading questions, writing tasks). Compare semantics before deciding which copy wins. Regular 3 and Regular 4 config.audio contain prose about missing audio. Check actual listening tracks. The asset route in 02 omits .mpeg.

### Contract and scoring

* G frontend/src/pages/exam/components/questions/questionRegistry.js:20–48 maps type to renderer. QuestionBlock.jsx:14–17 handles unknowns. Backend src/features/scoring/paperValidation.js:4–27,45–57 omits multiTextInput and imageGridInputs, accepts instruction, passage, text, heading, image, audio without registry entries and skips all example prefixes. Require a paired contract test. WritingExam.jsx:138–179 under components/writing renders writingText via points and otherwise silently drops unknown tasks.
* G backend/src/features/scoring/paperSlots.js:4–99 expects q on single inputs, sentences[].segments[], slots/images, rows[].lines[], word-bank lines, matching leftItems, crossword entries or ordered items. IDs are scoped to paper version and module. Validate option IDs, example positions, group uniqueness and required q before admission. paper.js:47–99 applies correction overrides, maps wordSearch and checks answer IDs. objectiveRows.js:21–100 gives proportional credit for unique word hits or matching parts, exact order for correctOrder, otherwise accepted-answer credit with marks. answerText.js:8–41 normalizes responses. attempts.service.js:100–114 skips writing. Preserve staff review and separate speaking grades.
* I frontend/src/pages/exam/components/questions/QuestionBlock.jsx:51–269 branches by type. Map occurs as metadata with enabled/startQuestion/endQuestion, no direct branch. Verify actual use. Reading passage containers use separate data. I backend/src/features/scoring/services/objective.js:1, objective/multiChoice.js:1 and bands/bandFromRaw.js:1 separate objective, multiple responses and band conversion. Individual IELTS key correctness and display-only subtypes UNVERIFIED. I repeated IDs need namespacing before reuse.

### Current and proposed import

G database/seedTests.js:8–39 reads frontend/tests/index.json and copies recursively under a normalized folder into TESTS_ROOT. packageUtils.js:8–31 resolves ID before name. The existing name-based folders can coexist with new slugs. Lines 41–69 infer only A1/A2, guess category from title, validate after copying and insert published even without checking the validation result. Conflict updates keep existing category if present. No whole-catalog transaction shown. I backend/scripts/library/sync-catalog.js:1 and publish-all.js:20–39 separate synchronization and publication. The latter stores validation with publication. Verify rejection semantics before reuse.

1. Freeze writes for cutover. Inventory logical IDs, config IDs, folder aliases, categories, assignments, corrections, attempt snapshots and media. Reconcile all 11 differences with owner approval. Keep originals read-only.
2. Use one private package source and explicit manifest with stable immutable ID, version, level, category, ordered modules, asset hashes and schema version. Map current IDs via unique aliases. Never regenerate existing IDs from titles.
3. Dry-run parse, schema by type, duplicate and orphan keys, renderer coverage, media containment/existence, marks and full preparePaper. Quarantine failures as drafts. Require reviewed keys, especially worksheets. No fabricated answers.
4. Stage immutable assets first. In one catalog transaction lock import, upsert categories and logical papers by stable ID, insert unique paper version by ID and digest, associate reviewed corrections and atomically change published pointer. Same hash is a no-op. Never delete missing rows implicitly.
5. Preserve foreign keys, historical scores and frozen JSON from database/migrations/018_attempt_papers.sql:1. Pin media versions. For missing historic keys retain stored totals and mark unknown. Rehearse twice on disposable restored synthetic data. Compare counts, references, scores and hashes, simulate failure and roll back pointer. Never overwrite live attempts.

### Validation issue breakdown

Temporary readPaperBundle and answerKeyProblems diagnostic scan by message category (paperValidation.js:39–174). Multiple reports per blocked module are possible. Orphan keys may follow unsupported blocks. Verify slot extraction before replacing keys.

|Folder|Module|Diagnostics|
|---|---|---|
|A1-unit 2|listening|unsupported block type ×1, no matching question ×4|
|A2-unit 10|grammar|unsupported block type ×1, no matching question ×8|
|Regular 4|grammar|unsupported block type ×2, no matching question ×2|
|Regular 6|grammar|unsupported block type ×3, no matching question ×3|
|A2 Regular 3|grammar|unsupported block type ×6, no matching question ×6|
|A2 Regular 3|writing|no matching question ×4|
|A2 Regular 4|writing|no matching question ×5|
|A1 Worksheet 1|grammar|unsupported block type ×6, no matching question ×6|
|A1 Worksheet 2|grammar|unsupported block type ×1, no matching question ×1|
|A1 Worksheet 3|grammar|unsupported block type ×5, no matching question ×5|
|A1 Worksheet 4|grammar|unsupported block type ×6, no matching question ×6, empty answer ×6|
|A1 Worksheet 6|grammar|unsupported block type ×7, no matching question ×7, empty answer ×14|
|A1 Worksheet 9|grammar|empty answer ×5|
|A1 Worksheet 10|grammar|unsupported block type ×12, no matching question ×12|
|A2 Worksheet 1|grammar|unsupported block type ×10, no matching question ×10, empty answer ×2|
|A2 Worksheet 2|grammar|unsupported block type ×3, no matching question ×3, empty answer ×3|
|A2 Worksheet 3|grammar|unsupported block type ×4, no matching question ×4, empty answer ×19|
|A2 Worksheet 4|grammar|empty answer ×10|
|A2 Worksheet 5|grammar|unsupported block type ×6, no matching question ×6|
|A2 Worksheet 6|grammar|empty answer ×2|
|A2 Worksheet 7|grammar|empty answer ×1|
|A2 Worksheet 9|grammar|empty answer ×5|
|A2 Worksheet 10|grammar|unsupported block type ×9, no matching question ×9|
|A2 Worksheet 12|grammar|empty answer ×5|
|A2 Worksheet 13|grammar|empty answer ×1|
|A2 Worksheet 14|grammar|unsupported block type ×18, no matching question ×18, empty answer ×4|
|A2 Worksheet 15|grammar|empty answer ×5|
|A2 Worksheet 16|grammar|empty answer ×2|
|A2 Worksheet 17|grammar|unsupported block type ×6, empty answer ×21, no matching question ×6|
|A2 Worksheet 18|grammar|unsupported block type ×12, no matching question ×12, empty answer ×8|
|A2 Worksheet 20|grammar|unsupported block type ×25, no matching question ×25|
