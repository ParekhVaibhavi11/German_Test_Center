import test from 'node:test';
import assert from 'node:assert/strict';
import { extractModuleParts, extractPartQuestions } from '../utils/correctionNavigation.js';

test('extractModuleParts and extractPartQuestions handle standard and nested objective blocks', () => {
  const data = {
    sections: [
      {
        title: 'Teil 1',
        blocks: [
          { type: 'exampleChoice', q: 0, prompt: 'Example' },
          { type: 'choice', q: 2, prompt: 'Second question', options: { a: 'der', b: 'die' } },
          { type: 'noticeChoice', q: 1, text: 'First question' },
        ],
      },
      {
        title: 'Teil 2',
        blocks: [
          {
            type: 'sentenceGaps',
            sentences: [{ segments: [{ q: 3 }, { text: 'und' }, { q: 4, example: true }] }],
          },
          {
            type: 'matching',
            leftItems: [{ q: 5, text: 'A' }],
            rightItems: [{ id: '1', text: 'One' }],
          },
          {
            type: 'conversationOrdering',
            items: [
              { id: 'a', position: 1, example: true },
              { id: 'b', q: 6 },
            ],
          },
          {
            type: 'wordSearch',
            prompt: 'Find words',
          },
        ],
      },
    ],
  };

  const answers = {
    answers: { 1: 'richtig', 2: 'a', 3: 'bin', 5: '1', 6: '2' },
    wordSearch: { question: 7, acceptedAnswers: ['HALLO'] },
  };

  const parts = extractModuleParts('grammar', data);
  assert.equal(parts.length, 2);
  assert.equal(parts[0].label, 'Part 1');
  assert.equal(parts[1].label, 'Part 2');

  const p1Questions = extractPartQuestions(parts[0], answers);
  assert.deepEqual(
    p1Questions.map((q) => q.q),
    ['1', '2']
  );
  assert.equal(p1Questions[0].kindLabel, 'Richtig / Falsch');
  assert.equal(p1Questions[1].answerEntry, 'a');

  const p2Questions = extractPartQuestions(parts[1], answers);
  assert.deepEqual(
    p2Questions.map((q) => q.q),
    ['3', '5', '6', '7']
  );
  assert.equal(p2Questions[3].blockType, 'wordSearch');
});

test('extractModuleParts and extractPartQuestions handle writing tasks as manual tasks', () => {
  const data = {
    tasks: [
      { id: 'task-1', title: 'Formular', prompt: 'Fill in the form' },
      { id: 'task-2', title: 'Brief', prompt: 'Write a short email' },
    ],
  };

  const parts = extractModuleParts('writing', data);
  assert.equal(parts.length, 2);
  assert.equal(parts[0].label, 'Task 1');
  assert.equal(parts[1].label, 'Task 2');

  const q1 = extractPartQuestions(parts[0]);
  assert.equal(q1.length, 1);
  assert.equal(q1[0].isWriting, true);
  assert.equal(q1[0].kindLabel, 'Writing Task');
});
