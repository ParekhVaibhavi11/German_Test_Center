export const NO_INFORMATION_VALUE = '(keine Information)';

const INVISIBLE_CHARS = /[\u00AD\u200B-\u200D\u2060\uFEFF]/g;

/**
 * Normalize a German answer string for comparison without folding umlauts or ß.
 */
export function normalize(value) {
  if (value === null || value === undefined) return '';
  let text = String(value)
    .normalize('NFC')
    .replace(INVISIBLE_CHARS, '')
    .replace(/[\u2018\u2019\u201A\u201B\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F\u2033]/g, '"')
    .replace(/[\r\n\u00A0]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

  // Ignore a trailing sentence-ending ., !, or ? unless the string is only punctuation.
  const stripped = text.replace(/\s*[.!?]+$/, '').trim();
  return stripped || text;
}

/**
 * Extract the list of accepted answer strings from an answer-key entry.
 */
export function acceptedAnswersFor(entry) {
  if (entry === null || entry === undefined) return [];
  if (typeof entry === 'string' || typeof entry === 'number') return [String(entry)];
  if (Array.isArray(entry)) return entry.map((item) => String(item));
  if (typeof entry === 'object' && Array.isArray(entry.acceptedAnswers)) {
    return entry.acceptedAnswers.map((item) => String(item));
  }
  return [];
}

/**
 * Check whether a student's response matches any accepted answer.
 */
export function isCorrect(studentAnswer, accepted) {
  const list = Array.isArray(accepted) ? accepted : acceptedAnswersFor(accepted);
  if (!list.length) return false;
  const normalizedStudent = normalize(studentAnswer);
  if (!normalizedStudent) return false;
  return list.some((candidate) => {
    const normalizedCandidate = normalize(candidate);
    return normalizedCandidate !== '' && normalizedStudent === normalizedCandidate;
  });
}
