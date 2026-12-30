import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const root = await mkdtemp(path.join(tmpdir(), 'cbt-corr-verify-'));
process.env.TESTS_ROOT = root;
after(() => rm(root, { recursive: true, force: true }));

const { pool } = await import('../../../core/config/db.js');
const service = await import('../services/library.service.js');
const { preparePaper, gradeModule } = await import('../../scoring/paper.js');

const paper = { id: 'verify-all-types', name: 'VerifyAllTypes', status: 'published', level: 'A2' };
const staff = { id: 1, role: 'admin', name: 'Admin' };

const readingQuestions = {
  sections: [
    {
      title: 'All Objective Types',
      blocks: [
        { type: 'choice', q: 1, prompt: 'Article', options: { a: 'der', b: 'die', c: 'das' } },
        {
          type: 'imageChoice',
          q: 2,
          prompt: 'Picture',
          options: { a: { text: 'One', image: 'a.png' }, b: { text: 'Two', image: 'b.png' } },
        },
        {
          type: 'sourceChoice',
          q: 3,
          prompt: 'Source',
          allowNoInformation: true,
          sources: { A: 'Anzeige A', B: 'Anzeige B' },
        },
        { type: 'noticeChoice', q: 4, text: 'Notice' },
        { type: 'textInput', q: 5, prompt: 'City' },
        { type: 'multiTextInput', q: 6, prompt: 'Two blanks', items: [] },
        { type: 'imageGridInputs', items: [{ q: 7, label: 'Grid' }] },
        { type: 'noteCompletion', items: [{ q: 8, label: 'Note' }] },
        { type: 'sentenceGaps', sentences: [{ segments: [{ q: 9 }] }] },
        { type: 'imageOrderingDrop', slots: [{ q: 10, label: 'Slot' }], images: [] },
        { type: 'imageDialogueRow', rows: [{ lines: [{ q: 11, label: 'Line' }] }] },
        {
          type: 'conversationOrdering',
          items: [
            { id: 'ex', position: 1, example: true },
            { id: 'i1', q: 12 },
          ],
        },
        {
          type: 'conversationOrdering',
          q: 13,
          items: [{ id: 's1' }, { id: 's2' }],
        },
        { type: 'dialogueWordBank', wordBank: ['Hallo', 'Tschüss'], lines: [{ q: 14 }] },
        {
          type: 'matching',
          leftItems: [{ q: 15, text: 'Left' }],
          rightItems: [{ id: 'X', text: 'Right X' }, { id: 'Y', text: 'Right Y' }],
        },
        { type: 'crossword', entries: [{ q: 16, clue: 'Clue' }] },
        { type: 'wordSearch', q: 17, prompt: 'Grid' },
      ],
    },
  ],
};

const originalAnswers = {
  answers: {
    1: { acceptedAnswers: ['a'], marks: 2 },
    2: 'a',
    3: 'A',
    4: 'richtig',
    5: 'Berlin',
    6: { parts: ['Montag', '10 Uhr'], marks: 2 },
    7: 'Haus',
    8: 'Zug',
    9: 'bin',
    10: '1',
    11: 'ja',
    12: '2',
    13: { correctOrder: ['s1', 's2'], marks: 2 },
    14: 'Hallo',
    15: 'X',
    16: 'BROT',
  },
  wordSearch: { question: 17, acceptedAnswers: ['APFEL'] },
};

await mkdir(path.join(root, paper.id, 'reading'), { recursive: true });
await writeFile(path.join(root, paper.id, 'config.json'), JSON.stringify({ sections: ['reading'] }));
await writeFile(path.join(root, paper.id, 'reading/questions.json'), JSON.stringify(readingQuestions));
await writeFile(path.join(root, paper.id, 'reading/answers.json'), JSON.stringify(originalAnswers));

test('corrections across all A1/A2 objective types preserve marks, update future scoring, and keep existing attempts immutable', async (t) => {
  const dbRows = new Map();

  t.mock.method(pool, 'query', async (sql, params) => {
    if (/^DELETE FROM question_corrections/i.test(sql)) {
      dbRows.delete(`${params[1]}:${params[2]}`);
      return { rows: [] };
    }
    if (/FROM test_papers WHERE id/i.test(sql)) return { rows: [paper] };
    if (/^SELECT.*FROM question_corrections/i.test(sql)) {
      return { rows: [...dbRows.values()] };
    }
    if (/INSERT INTO question_corrections/i.test(sql)) {
      const row = {
        id: dbRows.size + 1,
        test_id: params[0],
        module: params[1],
        question_id: params[2],
        correction_json: JSON.parse(params[3]),
        updated_by: params[4],
      };
      dbRows.set(`${row.module}:${row.question_id}`, row);
      return { rows: [row] };
    }
    throw new Error(`Unexpected SQL: ${sql}`);
  });

  const baseBundle = {
    paper,
    config: { sections: ['reading'] },
    modules: ['reading'],
    reading: { data: readingQuestions, answers: structuredClone(originalAnswers) },
    corrections: [],
  };

  // 1. Freeze an existing attempt BEFORE any corrections
  const existingFrozen = preparePaper(baseBundle, 'reading');
  const studentSubmissionForOld = { 1: 'a', 5: 'Berlin', 6: ['Montag', '10 Uhr'], 13: ['s1', 's2'] };
  const oldScoreBefore = gradeModule(existingFrozen.reading, studentSubmissionForOld);
  assert.equal(oldScoreBefore.score, 7); // q1(2) + q5(1) + q6(2) + q13(2)

  // 2. Apply corrections across representative objective types
  const updates = [
    ['1', { acceptedAnswers: ['b', 'c'], marks: 99 }], // multi-choice + marks tamper check
    ['2', 'b'],
    ['3', ['B', '0']], // sourceChoice with allowNoInformation
    ['4', 'falsch'],
    ['5', ['München', 'Munchen']], // multi-variant German text
    ['6', { parts: [['Dienstag', 'dienstags'], '11 Uhr'] }],
    ['7', 'Garten'],
    ['8', 'Bus'],
    ['9', 'bist'],
    ['10', '2'],
    ['11', 'nein'],
    ['13', { correctOrder: ['s2', 's1'] }],
    ['14', 'Tschüss'],
    ['15', 'Y'],
    ['16', 'KÄSE'],
  ];

  for (const [qId, updatedAnswer] of updates) {
    await service.saveCorrection(staff, paper.id, 'reading', qId, { updatedAnswer });
  }

  // 3. Existing frozen attempt remains unchanged
  const oldScoreAfter = gradeModule(existingFrozen.reading, studentSubmissionForOld);
  assert.equal(oldScoreAfter.score, 7);

  // 4. Future attempt uses all saved corrections & preserves marks
  const futureBundle = { ...baseBundle, corrections: [...dbRows.values()] };
  const futureFrozen = preparePaper(futureBundle, 'reading');

  // Old answers for q1 and q5 now score 0; new answers (including multiple variants) score full marks
  const futureAttempt = {
    1: 'c', // newly accepted (2 marks)
    2: 'b', // 1
    3: '0', // 1
    4: 'falsch', // 1
    5: 'München', // 1
    6: ['dienstags', '11 Uhr'], // 2
    7: 'Garten', // 1
    8: 'Bus', // 1
    9: 'bist', // 1
    10: '2', // 1
    11: 'nein', // 1
    12: '2', // unchanged (1)
    13: ['s2', 's1'], // 2
    14: 'Tschüss', // 1
    15: 'Y', // 1
    16: 'KÄSE', // 1
    17: ['APFEL'], // wordSearch unchanged (1)
  };
  const futureResult = gradeModule(futureFrozen.reading, futureAttempt);
  assert.equal(futureResult.score, futureResult.maxScore);
  assert.equal(futureResult.maxScore, 20);

  // 5. Restore Original on q1 reverts future attempts back to 'a' with 2 marks preserved
  await service.removeCorrection(paper.id, 'reading', '1');
  const restoredBundle = { ...baseBundle, corrections: [...dbRows.values()] };
  const restoredFrozen = preparePaper(restoredBundle, 'reading');
  assert.equal(gradeModule(restoredFrozen.reading, { 1: 'c' }).score, 0);
  assert.equal(gradeModule(restoredFrozen.reading, { 1: 'a' }).score, 2);
});
