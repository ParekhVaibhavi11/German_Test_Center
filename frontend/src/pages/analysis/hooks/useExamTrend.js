import { useMemo } from 'react';
import { useAsyncResource } from '../../../hooks/useAsyncResource.js';
import { dateText, percentage } from '../../../components/performanceModel.js';
import { fetchExamTrend } from '../api/analysisApi.js';

function shapeExamTimeline(rows = []) {
  return rows.map((row, index) => {
    const responses = row.responses_json || {};
    const listening = percentage(responses.listening?.score, responses.listening?.maxScore);
    const reading = percentage(responses.reading?.score, responses.reading?.maxScore);
    const grammar = percentage(responses.grammar?.score, responses.grammar?.maxScore);
    const writing =
      row.writing_score !== null && row.writing_score !== undefined && Number(row.writing_max) > 0
        ? percentage(row.writing_score, row.writing_max)
        : percentage(responses.writing?.score, responses.writing?.maxScore);

    const hasObj =
      row.objective_score !== null &&
      row.objective_score !== undefined &&
      Number(row.objective_max) > 0;
    const hasWriting =
      row.writing_score !== null &&
      row.writing_score !== undefined &&
      Number(row.writing_max) > 0;

    let overall = null;
    if (hasObj || hasWriting) {
      const earned =
        (hasObj ? Number(row.objective_score) : 0) +
        (hasWriting ? Number(row.writing_score) : 0);
      const max =
        (hasObj ? Number(row.objective_max) : 0) +
        (hasWriting ? Number(row.writing_max) : 0);
      overall = percentage(earned, max);
    }

    return {
      key: String(row.id ?? index),
      sitting: index + 1,
      label: `#${index + 1}`,
      testId: row.test_id,
      date: dateText(row.sat_at || row.submitted_at || row.started_at),
      listening,
      reading,
      grammar,
      writing,
      overall,
    };
  });
}

export function useExamTrend(studentId) {
  const resource = useAsyncResource(
    () => fetchExamTrend(studentId),
    [studentId]
  );

  const rows = resource.data?.results || [];
  const points = useMemo(() => shapeExamTimeline(rows), [rows]);
  const papers = useMemo(
    () => [
      ...new Map(
        rows.map((row) => [row.test_id, { id: row.test_id, name: row.test_name || row.test_id }])
      ).values(),
    ],
    [rows]
  );

  return {
    points,
    papers,
    loaded: !resource.loading && !resource.error,
    error: resource.error,
  };
}
