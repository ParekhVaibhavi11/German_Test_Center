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

function rowStatusLabel(ok, given) {
  if (typeof ok !== 'boolean') return 'Recorded';
  if (ok) return 'Correct';
  return given && String(given).trim() !== '' ? 'Wrong' : 'Empty';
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
  const overallPct = percentage(overallScore, overallMax);
  const lines = [
    'BFF German CBT — Complete Result Report',
    '=========================================',
    `Student: ${attempt.student_name || '—'}`,
    `Batch: ${attempt.batch_name || '—'}`,
    `Paper: ${attempt.paper_name || attempt.paper_id || '—'}`,
    `Mode: ${attempt.mode === 'exam' ? 'Exam' : 'Practice'}`,
    `Date: ${dateText(attempt.submitted_at || attempt.started_at || attempt.session_starts_at)}`,
    `Started: ${dateTimeText(attempt.started_at)}`,
    `Submitted: ${dateTimeText(attempt.submitted_at)}`,
    `Warnings: ${Number(attempt.warning_count || 0)}`,
    `Overall: ${overallMax > 0 ? `${overallScore}/${overallMax}${overallPct !== null ? ` (${overallPct}%)` : ''}` : '—'}`,
    '',
    'Module Summary',
    '--------------',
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
    lines.push('Writing: Pending evaluation');
  }

  if (speakingData && speakingData.score !== null && speakingData.score !== undefined) {
    lines.push(`Speaking: ${speakingData.score}/${speakingData.maxScore ?? 25}`);
  }

  if (
    !moduleBreakdowns.length &&
    (attempt.writing_score === null || attempt.writing_score === undefined) &&
    !writingDetails.formRows.length &&
    !writingDetails.freeTextTasks.length &&
    !(speakingData && speakingData.score !== null && speakingData.score !== undefined)
  ) {
    lines.push('Not attempted');
  }

  for (const mod of moduleBreakdowns) {
    lines.push('', `${mod.label} (${mod.obtained ?? '—'}/${mod.max ?? '—'})`, '-'.repeat(40));
    if (!mod.rows?.length) {
      lines.push('No question detail recorded.');
      continue;
    }
    for (const row of mod.rows) {
      const given = row.student && String(row.student).trim() !== '' ? String(row.student) : '';
      const status = rowStatusLabel(row.ok, given);
      const marksText =
        row.marksObtained !== null && row.maxMarks !== null
          ? ` | Marks: ${row.marksObtained}/${row.maxMarks}`
          : '';
      lines.push(
        `Q${row.q} | ${row.questionText || '—'} | Given: ${given || 'No answer'} | Correct: ${row.correct || '—'} | Result: ${status}${marksText}`
      );
    }
  }

  if (writingDetails.formRows.length || writingDetails.freeTextTasks.length || attempt.writing_feedback) {
    lines.push('', 'Writing Detail', '-'.repeat(40));
    if (writingDetails.formRows.length) {
      lines.push('Form Answers (Teil 1):');
      for (const row of writingDetails.formRows) {
        const status = rowStatusLabel(row.ok, row.given);
        lines.push(
          `Q${row.q} | ${row.label || '—'} | Given: ${row.given || 'No answer'} | Correct: ${row.correct || '—'} | Result: ${status}`
        );
      }
    }
    for (const task of writingDetails.freeTextTasks) {
      lines.push('', `[${task.title}]`, task.text || 'No response submitted.');
    }
    if (attempt.writing_feedback) {
      lines.push('', `Writing feedback: ${attempt.writing_feedback}`);
    }
  }

  if (speakingData) {
    lines.push('', 'Speaking Detail', '-'.repeat(40));
    lines.push(
      `Score: ${speakingData.score !== null && speakingData.score !== undefined ? `${speakingData.score}/${speakingData.maxScore ?? 25}` : 'Pending evaluation'}`
    );
    if (speakingData.feedback) {
      lines.push(`Speaking feedback: ${speakingData.feedback}`);
    }
  }

  const slug = String(attempt.student_name || attempt.paper_id || 'result')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
  downloadFile(`result-${slug}.txt`, lines.join('\n'), 'text/plain;charset=utf-8');
}
