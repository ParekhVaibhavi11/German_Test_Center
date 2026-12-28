import test from 'node:test';
import assert from 'node:assert/strict';
import { candidatePaper, gradeModule, preparePaper } from '../src/features/scoring/paper.js';

test('nested candidate projection preserves public slots, media and locked examples only', () => {
  const candidate = candidatePaper({
    paper: { id: 'test', validation: { answerKey: 'private' } },
    modules: ['grammar'], config: { answerKeys: 'private', notes: { listeningQ5: 'private' } },
    corrections: [{ correction_json: 'private' }],
    grammar: { answers: { answers: { 1: 'private' } }, data: { sections: [{ blocks: [
      { type: 'exampleChoice', answer: 'a', options: { a: 'worked' } },
      { type: 'sentenceGaps', sentences: [{ segments: [{ q: 1, acceptedAnswers: ['private'] }] }] },
      { type: 'imageChoice', q: 2, answer: 'private', options: { a: { image: 'a.png', solution: 'private' } } },
    ] }] } },
  });
  assert.deepEqual(candidate.grammar.questionIds, ['1', '2']);
  const blocks = candidate.grammar.data.sections[0].blocks;
  assert.equal(blocks[0].answer, 'a');
  assert.equal(blocks[2].options.a.image, 'a.png');
  assert.doesNotMatch(JSON.stringify(candidate), /private/);
});

test('server grades German variants, order, fractional gaps and unique word search credit', () => {
  const part = { data: {}, answers: {
    answers: {
      1: ['Österreich', 'Oesterreich'],
      2: { correctOrder: ['b', 'a'], marks: 2 },
      3: { parts: [{ acceptedAnswers: ['der'] }, { acceptedAnswers: ['die'] }], marks: 1 },
    },
    wordSearch: { question: 4, acceptedAnswers: ['Haus', 'Buch'], maxMarks: 2 },
  } };
  assert.deepEqual(gradeModule(part, {}), { score: 0, maxScore: 6 });
  assert.deepEqual(gradeModule(part, {
    1: 'Oesterreich', 2: ['b', 'a'], 3: 'der | falsch', 4: ['Haus', 'haus', 'Buch'],
  }), { score: 5.5, maxScore: 6 });
  assert.equal(gradeModule(part, { 1: 'Osterreich', 2: ['a', 'b'] }).score, 0);
  assert.throws(() => gradeModule(part, { 12: 'unknown' }), /Unknown question/);
});

test('unscorable papers cannot issue a new attempt', () => {
  assert.throws(() => preparePaper({ config: { sections: ['reading'] }, modules: [] }), /incomplete/);
  assert.throws(() => preparePaper({
    config: {}, modules: ['reading'], reading: { data: { sections: [] }, answers: {} },
  }), /staff review/);
});
