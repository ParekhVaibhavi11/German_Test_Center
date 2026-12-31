import { MODULES, percentage } from '../../../components/performanceModel.js';

const MODULE_KEYS = ['listening', 'reading', 'grammar', 'writing', 'speaking'];

export const pctOrDash = (value) =>
  value === null || value === undefined ? '—' : `${Number(value).toFixed(1)}%`;

export function attemptKind(attempt) {
  if (attempt?.target_module && MODULE_KEYS.includes(attempt.target_module)) {
    return attempt.target_module;
  }
  if (Array.isArray(attempt?.paper_modules) && attempt.paper_modules.length > 1) {
    return 'full';
  }
  const responses = attempt?.responses_json || {};
  const active = MODULE_KEYS.filter((key) => {
    if (key === 'writing') {
      return Boolean(responses.writing) || Number(attempt?.writing_max) > 0;
    }
    return Boolean(responses[key]);
  });
  if (active.length === 1) return active[0];
  return 'full';
}

export function attemptModuleScores(attempt) {
  const responses = attempt?.responses_json || {};
  const out = {};
  for (const { key } of MODULES) {
    if (key === 'writing') {
      const score = attempt?.writing_score;
      const max = attempt?.writing_max;
      out.writing =
        Number(max) > 0 && score !== null && score !== undefined
          ? percentage(score, max)
          : percentage(responses.writing?.score, responses.writing?.maxScore);
    } else {
      out[key] = percentage(responses[key]?.score, responses[key]?.maxScore);
    }
  }
  out.speaking = percentage(responses.speaking?.score, responses.speaking?.maxScore);
  return out;
}

export function attemptOverallPct(attempt) {
  if (!attempt || attempt.status === 'in_progress') return null;
  const hasObj =
    attempt.objective_score !== null &&
    attempt.objective_score !== undefined &&
    Number(attempt.objective_max) > 0;
  const hasWriting =
    attempt.writing_score !== null &&
    attempt.writing_score !== undefined &&
    Number(attempt.writing_max) > 0;

  if (hasObj || hasWriting) {
    const earned =
      (hasObj ? Number(attempt.objective_score) : 0) +
      (hasWriting ? Number(attempt.writing_score) : 0);
    const max =
      (hasObj ? Number(attempt.objective_max) : 0) +
      (hasWriting ? Number(attempt.writing_max) : 0);
    return percentage(earned, max);
  }

  const speaking = attempt.responses_json?.speaking;
  if (speaking && Number(speaking.maxScore) > 0 && speaking.score !== undefined) {
    return percentage(speaking.score, speaking.maxScore);
  }
  return null;
}

export function groupPracticeAttempts(attempts = []) {
  const groups = new Map();
  for (const attempt of attempts) {
    const kind = attemptKind(attempt);
    const testId = attempt.paper_id;
    const key = `${attempt.user_id || 'me'}::${testId}::${kind}`;
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        kind,
        testId,
        paperName: attempt.paper_name || testId,
        userId: attempt.user_id,
        studentName: attempt.student_name || '',
        attempts: [],
      });
    }
    groups.get(key).attempts.push(attempt);
  }

  return [...groups.values()].map((group) => {
    const sorted = [...group.attempts].sort(
      (a, b) =>
        Date.parse(b.submitted_at || b.started_at) - Date.parse(a.submitted_at || a.started_at)
    );
    const scored = sorted.filter(
      (a) => a.status !== 'in_progress' && attemptOverallPct(a) !== null
    );
    const latest = sorted[0];
    const latestScored = scored[0] || null;
    const scores = scored.map(attemptOverallPct).filter((v) => v !== null);
    const best = scores.length ? Math.max(...scores) : null;
    return {
      ...group,
      attempts: sorted,
      count: sorted.length,
      latest,
      latestScored,
      best,
      latestOverall: latestScored ? attemptOverallPct(latestScored) : null,
    };
  });
}

export function practiceSummary(groups = [], latestScores = new Map()) {
  const completed = groups.filter((g) => g.latest?.status !== 'in_progress').length;
  const inProgress = groups.filter((g) => g.latest?.status === 'in_progress').length;
  const values = groups
    .map((g) => latestScores.get(g.key))
    .filter((v) => v !== null && v !== undefined);
  const average = values.length
    ? values.reduce((sum, v) => sum + v, 0) / values.length
    : null;
  return {
    total: groups.length,
    completed,
    inProgress,
    average,
  };
}
