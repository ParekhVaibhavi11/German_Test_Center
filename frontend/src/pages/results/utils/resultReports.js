import { dateText, dateTimeText, percentage } from '../../../components/performanceModel.js';

function downloadFile(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function exportModuleJson(moduleKey, payload, attemptId) {
  downloadFile(
    `german-result-${attemptId || 'attempt'}-${moduleKey}.json`,
    JSON.stringify(payload, null, 2),
    'application/json'
  );
}

export function completeReport({
  attempt,
  moduleBreakdowns = [],
  writingDetails = { formRows: [], freeTextTasks: [] },
  speakingData = null,
  overallScore = 0,
  overallMax = 0,
}) {
  if (!attempt) return;
  const lines = [
    `BFF German CBT — Result Report`,
    `================================`,
    `Student: ${attempt.student_name || '—'}`,
    `Batch: ${attempt.batch_name || '—'}`,
    `Paper: ${attempt.paper_name || attempt.paper_id || '—'}`,
    `Mode: ${attempt.mode === 'exam' ? 'Exam' : 'Practice'}`,
    `Date: ${dateText(attempt.submitted_at || attempt.started_at)}`,
    `Started: ${dateTimeText(attempt.started_at)}`,
    `Submitted: ${dateTimeText(attempt.submitted_at)}`,
    `Warnings: ${Number(attempt.warning_count || 0)}`,
    `Overall: ${overallMax > 0 ? `${overallScore}/${overallMax} (${percentage(overallScore, overallMax)}%)` : '—'}`,
    ``,
    `Modules`,
    `-------`,
  ];

  for (const mod of moduleBreakdowns) {
    const pct = percentage(mod.obtained, mod.max);
    lines.push(
      `${mod.short}: ${mod.obtained ?? '—'}/${mod.max ?? '—'}${pct !== null ? ` (${pct}%)` : ''}`
    );
  }

  if (attempt.writing_score !== null && attempt.writing_score !== undefined) {
    lines.push(`Writing: ${attempt.writing_score}/${attempt.writing_max ?? 25}`);
  } else if (writingDetails.formRows.length || writingDetails.freeTextTasks.length) {
    lines.push(`Writing: Pending evaluation`);
  }
  if (attempt.writing_feedback) {
    lines.push(`Writing feedback: ${attempt.writing_feedback}`);
  }

  if (speakingData && speakingData.score !== null && speakingData.score !== undefined) {
    lines.push(`Speaking: ${speakingData.score}/${speakingData.maxScore ?? 25}`);
  }
  if (speakingData?.feedback) {
    lines.push(`Speaking feedback: ${speakingData.feedback}`);
  }

  const slug = String(attempt.student_name || attempt.paper_id || 'result')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
  downloadFile(`result-${slug}.txt`, lines.join('\n'), 'text/plain;charset=utf-8');
}
