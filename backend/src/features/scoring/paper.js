import { objectiveRows } from './objectiveRows.js';
import { answerKeyProblems, collectQuestions } from './paperValidation.js';
import { BadRequestError, ConflictError } from '../../core/errors/AppError.js';

// Project only renderer fields. Unknown metadata, evaluator notes, rubrics and
// embedded answer lists never travel with a candidate paper.
const publicFields = new Set(`
  schemaVersion id testId type title subtitle durationMinutes audioMode intro sections
  audio passageTitle passage blocks prompt options q text image documents kind sources
  location noticeTitle notice sentences segments fields items cardTitle maxMarks description
  columns column example wordBank lines speaker before after guidance badge rule exampleNote
  inputMode instruction poolTitle slotsTitle label imageLabel src images value slots
  instructionBanner suffix prefix rows isSpacer slotColumns allowNoInformation placeholder
  answerJoiner leftItems number rightItems answerSlots grid readonly disabled content
  additionalImage context contextRef gridRows entries clue row direction length choices
  tasks formTitle inputType points closingInstruction sourceEmail from marks wordCues
  minimumWords prefilled name level language durations listening reading writing grammar
  totalMarks speakingIncluded multipleAudio moduleDescriptions grammarIncluded
`.trim().split(/\s+/));

function project(node, example = false, dictionary = false) {
  if (Array.isArray(node)) return node.map(item => project(item, example));
  if (!node || typeof node !== 'object') return node;
  const worked = example || node.example === true || String(node.type).startsWith('example');
  return Object.fromEntries(Object.entries(node)
    .filter(([key, value]) => publicFields.has(key) ||
      (worked && ['answer', 'answerId', 'position'].includes(key)) ||
      (dictionary && !/answer|correct|solution|rubric|secret|key/i.test(key) &&
        (typeof value === 'string' || value?.image || value?.text || value?.src)))
    .map(([key, value]) => [key, project(value, worked || key === 'example',
      ['options', 'sources', 'prefilled'].includes(key))]));
}

export function candidatePaper(bundle) {
  const { paper } = bundle;
  const modules = Array.isArray(bundle.config.sections)
    ? bundle.config.sections.filter(key => bundle.modules.includes(key)) : bundle.modules;
  const result = { paper: { id: paper.id, name: paper.name, level: paper.level },
    config: { ...project(bundle.config), sections: modules }, modules };
  for (const mod of modules) {
    const data = bundle[mod].data;
    result[mod] = { data: project(data), questionIds: [...collectQuestions(data).questions.keys()] };
  }
  return result;
}

export function gradingTest(part) {
  const answerKey = { ...part.answers?.answers };
  const wordSearchConfig = part.answers?.wordSearch;
  if (wordSearchConfig?.question) answerKey[wordSearchConfig.question] = wordSearchConfig.acceptedAnswers;
  return { ...part.data, answerKey, wordSearchConfig };
}

export function preparePaper(bundle, targetModule) {
  const sequence = bundle.config.sections ?? bundle.modules;
  if (!Array.isArray(sequence) || !sequence.length || new Set(sequence).size !== sequence.length ||
      sequence.some(key => !bundle.modules.includes(key) || !bundle[key]?.data)) {
    throw new ConflictError('The assigned paper is incomplete.');
  }
  if (targetModule && !sequence.includes(targetModule)) throw new BadRequestError('Module unavailable.');
  const modules = targetModule ? [targetModule] : sequence;
  const frozen = { paper: bundle.paper, config: bundle.config, modules };
  for (const mod of modules) {
    const part = structuredClone(bundle[mod]);
    for (const correction of bundle.corrections || []) {
      if (correction.module !== mod) continue;
      const key = correction.question_id;
      const change = correction.correction_json;
      const value = change?.updatedAnswer ?? change?.answer ?? change?.correctAnswer ?? change;
      const original = part.answers?.answers?.[key];
      if (original == null || String(part.answers.wordSearch?.question) === key) {
        throw new ConflictError('A paper correction requires staff review.');
      }
      const weighted = original && typeof original === 'object' && !Array.isArray(original);
      part.answers.answers[key] = weighted && (Array.isArray(value) || typeof value === 'string')
        ? { ...original, acceptedAnswers: [].concat(value) }
        : weighted && typeof value === 'object' ? { ...original, ...value } : value;
    }
    const { answerKey } = gradingTest(part);
    if (!(mod === 'writing' ? part.data.tasks?.length : Object.keys(answerKey).length) ||
        answerKeyProblems(part.data, answerKey).length) {
      throw new ConflictError('This paper needs staff review before it can be scored.');
    }
    frozen[mod] = part;
  }
  return frozen;
}

export function gradeModule(part, answers) {
  const test = gradingTest(part);
  for (const key of Object.keys(answers)) {
    if (!Object.hasOwn(test.answerKey, key)) throw new BadRequestError('Unknown question ID.');
  }
  const rows = objectiveRows(test, answers);
  return {
    score: rows.reduce((sum, row) => sum + row.marksObtained, 0),
    maxScore: rows.reduce((sum, row) => sum + row.maxMarks, 0),
  };
}

export function reviewRows(part, responses, released) {
  return objectiveRows(gradingTest(part), responses).map(row =>
    released === true || released?.includes?.(row.q) ? row : { ...row, correct: '' });
}
