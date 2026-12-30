import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCorrectionToEntry,
  editorStateToCorrectionPayload,
  entryToEditorState,
  extractChoiceOptions,
  extractOrderingOptions,
  formatAnswerSummary,
} from '../utils/correctionEditor.js';

test('choice editor preserves marks and supports single or multiple accepted answers', () => {
  const original = { acceptedAnswers: ['a'], marks: 2 };
  const state = entryToEditorState('choice', original);
  assert.equal(state.mode, 'choice');
  assert.deepEqual(state.selectedKeys, ['a']);

  const singlePayload = editorStateToCorrectionPayload('choice', original, {
    ...state,
    selectedKeys: ['b'],
  });
  assert.deepEqual(singlePayload, { marks: 2, acceptedAnswers: ['b'] });

  const multiPayload = editorStateToCorrectionPayload('choice', original, {
    ...state,
    multi: true,
    selectedKeys: ['a', 'b'],
  });
  assert.deepEqual(multiPayload, { marks: 2, acceptedAnswers: ['a', 'b'] });
});

test('textVariants and parts editors preserve marks and multiple accepted variants', () => {
  const originalText = 'der';
  const stateText = entryToEditorState('textInput', originalText);
  const payloadText = editorStateToCorrectionPayload('textInput', originalText, {
    ...stateText,
    variants: ['die', 'Die'],
  });
  assert.deepEqual(payloadText, ['die', 'Die']);

  const originalParts = { parts: [['Montag'], '10 Uhr'], marks: 3 };
  const stateParts = entryToEditorState('multiTextInput', originalParts);
  assert.equal(stateParts.mode, 'parts');
  assert.deepEqual(stateParts.parts, [['Montag'], ['10 Uhr']]);

  const payloadParts = editorStateToCorrectionPayload('multiTextInput', originalParts, {
    ...stateParts,
    parts: [['Montag', 'montags'], ['10:00']],
  });
  assert.deepEqual(payloadParts, {
    marks: 3,
    parts: [['Montag', 'montags'], '10:00'],
  });
});

test('sequence and ordering helpers extract valid positions and preserve marks', () => {
  const block = {
    type: 'conversationOrdering',
    items: [
      { id: '1', position: 1, example: true },
      { id: '2', q: 1 },
      { id: '3', q: 2 },
    ],
  };
  assert.deepEqual(extractOrderingOptions(block), [
    { key: '2', label: 'Position 2' },
    { key: '3', label: 'Position 3' },
  ]);

  const seqOriginal = { correctOrder: ['a', 'b', 'c'], marks: 2 };
  const seqState = entryToEditorState('sequence', seqOriginal);
  const seqPayload = editorStateToCorrectionPayload('sequence', seqOriginal, {
    ...seqState,
    order: ['b', 'a', 'c'],
  });
  assert.deepEqual(seqPayload, { marks: 2, correctOrder: ['b', 'a', 'c'] });
});

test('applyCorrectionToEntry overlays correction_json and formatAnswerSummary formats output', () => {
  const original = { acceptedAnswers: ['a'], marks: 2 };
  const merged = applyCorrectionToEntry(original, { updatedAnswer: ['b', 'c'] });
  assert.deepEqual(merged, { acceptedAnswers: ['b', 'c'], marks: 2 });
  assert.equal(formatAnswerSummary(merged), 'b / c');

  const sourceBlock = {
    type: 'sourceChoice',
    allowNoInformation: true,
    sources: { A: 'Anzeige A', B: 'Anzeige B' },
  };
  assert.equal(extractChoiceOptions(sourceBlock).length, 3);
});

import { validateEditorState } from '../utils/correctionEditor.js';

test('validateEditorState catches empty selections and blank variants', () => {
  assert.match(validateEditorState({ mode: 'choice', selectedKeys: [] }), /select at least one/i);
  assert.equal(validateEditorState({ mode: 'choice', selectedKeys: ['a'] }), '');
  assert.match(validateEditorState({ mode: 'textVariants', variants: ['   '] }), /non-empty/i);
  assert.equal(validateEditorState({ mode: 'textVariants', variants: ['der'] }), '');
  assert.match(
    validateEditorState({ mode: 'parts', parts: [['a'], ['  ']] }),
    /Each blank/i
  );
  assert.equal(validateEditorState({ mode: 'parts', parts: [['a'], ['b']] }), '');
});
