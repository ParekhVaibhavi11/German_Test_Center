const numeric = (value) => {
  if (value == null || String(value).trim() === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

function marks(score, max) {
  const earned = numeric(score);
  const possible = numeric(max);
  return earned == null || possible == null ? null : { earned, possible };
}

// Historical module responses may lack a score. Use awarded marks from the server,
// never a count of correct questions (partial and weighted marks are common).
function moduleMarks(response, rows) {
  const stored = marks(response?.score, response?.maxScore);
  if (stored || !rows?.length) return stored;
  let earned = 0;
  let possible = 0;
  for (const row of rows) {
    const value = marks(row.marksObtained, row.maxMarks);
    if (!value) return null;
    earned += value.earned;
    possible += value.possible;
  }
  return { earned, possible };
}

export function reviewMarks(attempt, assessment, bundle, moduleId) {
  const revision = assessment?.revision;
  // The initial unsaved copy has no revision ID.
  const saved = revision?.id != null;
  if (moduleId === 'writing') {
    return { original: marks(attempt.writing_score, attempt.writing_max), revised: null };
  }
  if (moduleId === 'objective') {
    return {
      original: marks(attempt.objective_score, attempt.objective_max),
      revised: saved ? marks(revision.revised_score, revision.revised_max) : null,
    };
  }
  return {
    original: moduleMarks(attempt.responses_json?.[moduleId], bundle[moduleId]?.reviewRows),
    revised: saved
      ? moduleMarks(revision.revised_responses_json?.[moduleId], assessment.rows?.[moduleId])
      : null,
  };
}

const points = (value) => Number(value.toFixed(4));

export function formatMarks(value) {
  return value ? `${points(value.earned)}/${points(value.possible)}` : '—';
}

export function markChange({ original, revised }) {
  if (!original || !revised || points(original.possible) !== points(revised.possible)) return null;
  const value = points(revised.earned - original.earned);
  return value > 0 ? `+${value}` : String(value);
}

export function hasDraftChanges(draft, saved = {}) {
  return Object.keys(draft).some(
    (key) => JSON.stringify(draft[key] ?? '') !== JSON.stringify(saved[key] ?? '')
  );
}
