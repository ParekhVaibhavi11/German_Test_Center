import { acceptedAnswersFor, NO_INFORMATION_VALUE, normalize } from './answerText.js';
import { blockSlots } from './paperSlots.js';

const SUPPORTED_BLOCK_TYPES = new Set([
  'choice',
  'imageChoice',
  'sourceChoice',
  'noticeChoice',
  'textInput',
  'multiTextInput',
  'imageGridInputs',
  'noteCompletion',
  'sentenceGaps',
  'imageOrderingDrop',
  'imageDialogueRow',
  'conversationOrdering',
  'dialogueWordBank',
  'matching',
  'crossword',
  'wordSearch',
  'instruction',
  'instructionBlock',
  'sectionLabel',
  'passage',
  'text',
  'heading',
  'image',
  'audio',
]);

/**
 * Collect all gradable question IDs and structural problems from module JSON.
 */
export function collectQuestions(data) {
  const questions = new Map();
  const problems = [];

  const add = (slot, where) => {
    const key = String(slot.q);
    if (questions.has(key)) {
      problems.push(`Question ${key} is used twice (${questions.get(key).where} / ${where})`);
    }
    questions.set(key, { ...slot, where });
  };

  (data?.sections || []).forEach((section, sectionIndex) => {
    const where = section?.title || `section ${sectionIndex + 1}`;
    (section?.blocks || []).forEach((block) => {
      if (!block || typeof block !== 'object') return;
      const type = String(block.type || '');
      if (type.startsWith('example')) return;
      if (type && !SUPPORTED_BLOCK_TYPES.has(type)) {
        problems.push(`Section "${where}": unsupported block type "${type}"`);
        return;
      }
      for (const slot of blockSlots(block)) {
        add(slot, where);
      }
    });
  });

  (data?.tasks || []).forEach((task) => {
    if (task?.type === 'structuredWriting' && !task?.autoEvaluate) return;
    const where = task?.title || task?.id || 'writing task';
    (task?.rows || []).forEach((row) => {
      if (row?.q == null) return;
      const info =
        row.inputType === 'choice'
          ? { q: String(row.q), kind: 'choice', options: row.options || [], strictOptions: row.options || [] }
          : { q: String(row.q), kind: 'text' };
      add(info, where);
    });
    const rawItems = Array.isArray(task?.items)
      ? task.items
      : Array.isArray(task?.questions)
        ? task.questions
        : [];
    rawItems.forEach((item) => {
      const key = item?.q ?? item?.id;
      if (key != null) add({ q: String(key), kind: 'text' }, where);
    });
  });

  return { questions, problems };
}

/**
 * Validate answer-key alignment against parsed question definitions.
 */
export function answerKeyProblems(questionsData, answerKey = {}) {
  const { questions, problems } = collectQuestions(questionsData);
  const keys = Object.keys(answerKey).sort((a, b) => Number(a) - Number(b));

  questions.forEach((info, q) => {
    if (!(q in answerKey)) {
      problems.push(`Question ${q} (${info.where}) has no answer-key entry`);
    }
  });

  const usedAnswers = new Map();
  for (const q of keys) {
    const info = questions.get(q);
    const entry = answerKey[q];
    if (!info) {
      problems.push(`Answer key ${q} has no matching question`);
    }

    if (Array.isArray(entry?.correctOrder)) {
      const expected = [...(info?.itemIds || [])].sort().join('|');
      if (info?.kind !== 'sequence') {
        problems.push(`Answer key ${q}: correctOrder is only valid for a whole-dialogue ordering question`);
      } else if ([...entry.correctOrder].sort().join('|') !== expected) {
        problems.push(`Answer key ${q}: correctOrder must list every dialogue line exactly once`);
      }
      continue;
    }

    if (Array.isArray(entry?.parts)) {
      if (!entry.parts.length) {
        problems.push(`Answer key ${q}: empty answer, so every response would be marked wrong`);
      }
      continue;
    }

    const understood =
      ['string', 'number'].includes(typeof entry) ||
      Array.isArray(entry) ||
      Array.isArray(entry?.acceptedAnswers);

    if (!understood) {
      problems.push(`Answer key ${q}: format not understood by the grader, so it would always be marked wrong`);
      continue;
    }

    const accepted = acceptedAnswersFor(entry);
    if (!accepted.length || accepted.some((answer) => answer !== NO_INFORMATION_VALUE && !normalize(answer))) {
      problems.push(`Answer key ${q}: empty answer, so every response would be marked wrong`);
      continue;
    }
    if (!info) continue;

    const options = info.strictOptions || info.options || info.group?.options;
    if (options) {
      const normalizedOptions = options.map(normalize);
      const hasValidOption = accepted.some((answer) => normalizedOptions.includes(normalize(answer)));
      if (!hasValidOption) {
        accepted.forEach((answer) => {
          problems.push(`Answer key ${q}: "${answer}" is not one of the options (${options.join(', ')})`);
        });
      }
    }

    if (info.kind === 'ordering') {
      accepted.forEach((answer) => {
        const position = Number(answer);
        if (!Number.isInteger(position) || position < 1 || position > info.group.size) {
          problems.push(`Answer key ${q}: position "${answer}" must be a whole number from 1 to ${info.group.size}`);
        } else if (info.group.examplePositions.includes(String(position))) {
          problems.push(`Answer key ${q}: position ${position} is already taken by the example line`);
        }
      });
    }

    if (info.group && accepted.length === 1) {
      const used = usedAnswers.get(info.group) || new Map();
      const answer = normalize(accepted[0]);
      if (used.has(answer)) {
        problems.push(`Answer key ${q}: "${accepted[0]}" is also the answer to question ${used.get(answer)}, but it can only be used once`);
      }
      used.set(answer, q);
      usedAnswers.set(info.group, used);
    }
  }

  usedAnswers.forEach((used, group) => {
    if (!group.size) return;
    const positions = new Set([...used.keys(), ...group.examplePositions]);
    const missing = Array.from({ length: group.size }, (_, index) => String(index + 1)).filter(
      (position) => !positions.has(position)
    );
    if (missing.length) {
      problems.push(`Dialogue ordering: no line has position ${missing.join(', ')}`);
    }
  });

  return problems;
}

/**
 * Collect referenced image and audio asset paths from a module JSON tree.
 */
export function collectAssets(value, refs = []) {
  if (Array.isArray(value)) {
    value.forEach((item) => collectAssets(item, refs));
  } else if (value && typeof value === 'object') {
    Object.entries(value).forEach(([key, nested]) => {
      if (['image', 'additionalImage', 'audio', 'src'].includes(key) && typeof nested === 'string') {
        refs.push(nested);
      } else {
        collectAssets(nested, refs);
      }
    });
  }
  return refs;
}
