import { acceptedAnswersFor, isCorrect, normalize } from './answerText.js';
import { extractQuestionMeta } from './questionMeta.js';

function formatStudentValue(val) {
  if (Array.isArray(val)) return val.join(', ');
  if (val === null || val === undefined) return '';
  return String(val);
}

function formatCorrectValue(entry) {
  if (!entry) return '';
  if (Array.isArray(entry.correctOrder)) return entry.correctOrder.join(' -> ');
  if (Array.isArray(entry.parts)) {
    return entry.parts.map((part) => acceptedAnswersFor(part)[0] || '').join(' | ');
  }
  return acceptedAnswersFor(entry).join(' / ');
}

/**
 * Build per-question objective grading rows for a module.
 */
export function objectiveRows(test, answers = {}) {
  const answerKey = test?.answerKey || {};
  const wordSearchConfig = test?.wordSearchConfig || null;
  const wordSearchQ = wordSearchConfig?.question != null ? String(wordSearchConfig.question) : null;
  const questionMeta = extractQuestionMeta(test);
  const keys = Object.keys(answerKey).sort((a, b) => Number(a) - Number(b));

  return keys.map((q) => {
    const entry = answerKey[q];
    const rawStudent = answers?.[q];
    const meta = questionMeta[q] || { questionText: '', section: '' };

    if (wordSearchQ && q === wordSearchQ) {
      const accepted = (wordSearchConfig.acceptedAnswers || acceptedAnswersFor(entry)).map(normalize).filter(Boolean);
      const maxMarks = Number(wordSearchConfig.maxMarks ?? accepted.length) || accepted.length || 1;
      const studentList = Array.isArray(rawStudent)
        ? rawStudent
        : typeof rawStudent === 'string'
          ? rawStudent.split(/[,|\n]+/).map((s) => s.trim()).filter(Boolean)
          : [];
      const uniqueHits = new Set(studentList.map(normalize).filter((s) => accepted.includes(s))).size;
      const marksObtained = accepted.length > 0
        ? Math.min(maxMarks, (uniqueHits / accepted.length) * maxMarks)
        : 0;
      return {
        q,
        questionText: meta.questionText,
        section: meta.section,
        student: formatStudentValue(rawStudent),
        correct: (wordSearchConfig.acceptedAnswers || []).join(', '),
        ok: uniqueHits > 0 && marksObtained >= maxMarks,
        marksObtained,
        maxMarks,
        isWordSearch: true,
      };
    }

    if (entry && typeof entry === 'object' && !Array.isArray(entry) && Array.isArray(entry.correctOrder)) {
      const maxMarks = Number(entry.marks ?? 1);
      const expected = entry.correctOrder.map(normalize);
      const actual = Array.isArray(rawStudent) ? rawStudent.map(normalize) : [];
      const ok = actual.length === expected.length && expected.every((val, idx) => val === actual[idx]);
      return {
        q,
        questionText: meta.questionText,
        section: meta.section,
        student: formatStudentValue(rawStudent),
        correct: formatCorrectValue(entry),
        ok,
        marksObtained: ok ? maxMarks : 0,
        maxMarks,
      };
    }

    if (entry && typeof entry === 'object' && !Array.isArray(entry) && Array.isArray(entry.parts)) {
      const parts = entry.parts;
      const maxMarks = Number(entry.marks ?? parts.length);
      const studentParts = Array.isArray(rawStudent)
        ? rawStudent
        : typeof rawStudent === 'string'
          ? rawStudent.split('|').map((s) => s.trim())
          : [];
      const matched = parts.reduce(
        (count, part, idx) => count + (isCorrect(studentParts[idx] ?? '', acceptedAnswersFor(part)) ? 1 : 0),
        0
      );
      const marksObtained = parts.length > 0 ? (matched / parts.length) * maxMarks : 0;
      return {
        q,
        questionText: meta.questionText,
        section: meta.section,
        student: formatStudentValue(rawStudent),
        correct: formatCorrectValue(entry),
        ok: parts.length > 0 && matched === parts.length,
        marksObtained,
        maxMarks,
      };
    }

    const maxMarks = Number(entry && typeof entry === 'object' && !Array.isArray(entry) ? (entry.marks ?? 1) : 1);
    const accepted = acceptedAnswersFor(entry);
    const ok = isCorrect(rawStudent, accepted);
    return {
      q,
      questionText: meta.questionText,
      section: meta.section,
      student: formatStudentValue(rawStudent),
      correct: formatCorrectValue(entry),
      ok,
      marksObtained: ok ? maxMarks : 0,
      maxMarks,
    };
  });
}
