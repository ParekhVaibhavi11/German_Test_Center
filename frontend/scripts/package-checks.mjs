import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { answerKeyProblems, collectAssets, collectQuestions } from '../src/utils/paperValidation.js';
export { collectQuestions, answerKeyProblems } from '../src/utils/paperValidation.js';

const INVISIBLE_CHARACTER = /[\u00ad\u200b-\u200d\u2060\ufeff]/;
// UTF-8 umlauts re-read as Windows-1252/Latin-1, e.g. "Ã¤" (ä), "Ã¼" (ü), "ÃŸ" (ß), "Ã–" (Ö).
const MOJIBAKE = /[ÃÂ][\u0080-¿ŒœŸ–—‘-„]/;


// Notepad's "UTF-8 with BOM" starts the file with U+FEFF; Vite strips it on import, so do the same.
export function parseJsonText(text) {
  return JSON.parse(String(text).replace(/^\ufeff/, ''));
}

export function readJsonFile(file) {
  return parseJsonText(readFileSync(file, 'utf8'));
}

// Every string in a parsed JSON file must be clean UTF-8 German text.
export function textProblems(value, where = '') {
  const problems = [];
  const visit = (node, at) => {
    if (typeof node === 'string') {
      if (node.includes('�')) problems.push(`${at}: contains "�" - the file was not saved as UTF-8 (e.g. ANSI)`);
      else if (MOJIBAKE.test(node)) problems.push(`${at}: contains garbled umlauts such as "Ã¤" - text was re-saved with the wrong encoding`);
      if (node !== node.normalize('NFC')) problems.push(`${at}: contains decomposed letters (NFD) - retype the umlauts`);
      const invisible = node.match(INVISIBLE_CHARACTER);
      if (invisible) problems.push(`${at}: contains invisible character U+${invisible[0].codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`);
      return;
    }
    if (Array.isArray(node)) node.forEach((item, index) => visit(item, `${at}[${index}]`));
    else if (node && typeof node === 'object') Object.entries(node).forEach(([key, item]) => visit(item, at ? `${at}.${key}` : key));
  };
  visit(value, where);
  return problems;
}



// Validates German-tests/<testId> the way src/services/loadTest.js loads it.
export function validateTest(testsDir, testId) {
  const dir = path.join(testsDir, testId);
  const errors = [];
  const exists = (relative) => {
    const file = path.resolve(dir, relative);
    const local = path.relative(dir, file);
    if (local.startsWith('..') || path.isAbsolute(local) || !existsSync(file)) return false;
    const stat = statSync(file);
    return stat.isFile() && stat.size > 0;
  };
  const read = (relative) => {
    if (!exists(relative)) {
      errors.push(`Missing file: German-tests/${testId}/${relative}`);
      return null;
    }
    try {
      const data = readJsonFile(path.join(dir, relative));
      if (data?.schemaVersion !== undefined && data.schemaVersion !== 1) errors.push(`Unsupported schemaVersion ${data.schemaVersion} in ${relative}`);
      errors.push(...textProblems(data, relative));
      return data;
    } catch (error) {
      errors.push(`Invalid JSON in German-tests/${testId}/${relative} (${error.message})`);
      return null;
    }
  };

  const config = read('config.json');
  if (!config) return errors;
  const configId = config.testId ?? config.id;
  if (configId !== testId) errors.push(`config.json id "${configId}" must be "${testId}"`);

  const sections = Array.isArray(config.sections) ? config.sections : ['listening', 'reading', 'writing'];
  if (!sections.length || new Set(sections).size !== sections.length ||
      sections.some(mod => !['listening', 'reading', 'grammar', 'writing'].includes(mod))) {
    return [...errors, 'Invalid or duplicate config sections'];
  }
  for (const module of sections) {
    const questions = read(module === 'writing' ? 'writing/tasks.json' : `${module}/questions.json`);
    const answersFile = `${module}/answers.json`;
    const answers = module === 'writing' && !exists(answersFile) ? { answers: {} } : read(answersFile);
    if (!questions || !answers) continue;
    const count = module === 'writing' ? questions.tasks?.length : collectQuestions(questions).questions.size;
    if (!count) errors.push(`${module}: no questions or tasks`);

    const minutes = questions.durationMinutes ?? config.durations?.[module];
    if (config.durations?.[module] != null && Number(minutes) !== Number(config.durations[module])) {
      errors.push(`${module}: config and body duration disagree`);
    }
    if (!(Number(minutes) > 0)) errors.push(`${module}: needs durationMinutes`);
    const readingTimes = [questions.readingTimeSeconds, ...(questions.sections || []).map((section) => section?.readingTimeSeconds)];
    if (readingTimes.some((value) => value !== undefined && !(typeof value === 'number' && value >= 0))) {
      errors.push(`${module}: readingTimeSeconds must be a number >= 0`);
    }

    const assets = collectAssets(questions);
    if (module === 'listening' && questions.audioMode !== 'perTask' && config.audio !== null) assets.push(config.audio || 'listening/audio.mp3');
    assets.filter((ref) => !/^(https?:|data:|blob:)/i.test(ref)).forEach((ref) => {
      if (!exists(ref.replace(/^\.?\//, ''))) errors.push(`${module}: missing asset German-tests/${testId}/${ref}`);
    });

    const answerKey = { ...(answers.answers || {}) };
    if (answers.wordSearch?.question && answers.wordSearch?.acceptedAnswers) answerKey[String(answers.wordSearch.question)] = answers.wordSearch.acceptedAnswers;
    errors.push(...answerKeyProblems(questions, answerKey).map((problem) => `${module}: ${problem}`));
  }
  return errors;
}
