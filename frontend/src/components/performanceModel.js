export const MODULES = [
  { key: 'listening', label: 'Listening' },
  { key: 'reading', label: 'Reading' },
  { key: 'grammar', label: 'Grammar' },
  { key: 'writing', label: 'Writing' },
];

export const dateText = (value) => {
  const date = new Date(value);
  return value && Number.isFinite(date.getTime())
    ? date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    : '—';
};

export const dateTimeText = (value) => {
  const date = new Date(value);
  return value && Number.isFinite(date.getTime())
    ? date.toLocaleString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Kolkata',
      })
    : '—';
};

export function percentage(score, maximum) {
  if (score === null || score === undefined || maximum === null || Number(maximum) <= 0)
    return null;
  const value = (Number(score) * 100) / Number(maximum);
  return Number.isFinite(value) ? Math.round(value * 10) / 10 : null;
}

export function attemptModules(attempt) {
  const responses = attempt.responses_json || {};
  return MODULES.flatMap(({ key, label }) => {
    const response = responses[key];
    if (!response && !(key === 'writing' && Number(attempt.writing_max) > 0)) return [];
    const score = key === 'writing' ? attempt.writing_score : response?.score;
    const maximum = key === 'writing' ? attempt.writing_max : response?.maxScore;
    return [{ key, label, score, maximum, percentage: percentage(score, maximum) }];
  });
}

export function groupPracticeAttempts(attempts) {
  const groups = new Map();
  for (const attempt of attempts) {
    const key = attempt.paper_id;
    if (!groups.has(key))
      groups.set(key, { key, paperId: key, name: attempt.paper_name || key, attempts: [] });
    groups.get(key).attempts.push(attempt);
  }
  return [...groups.values()].map((group) => ({
    ...group,
    attempts: group.attempts.sort(
      (a, b) =>
        Date.parse(b.submitted_at || b.started_at) - Date.parse(a.submitted_at || a.started_at)
    ),
  }));
}
