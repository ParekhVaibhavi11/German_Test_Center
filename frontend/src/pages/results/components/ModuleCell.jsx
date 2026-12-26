import React from 'react';
import { percentage } from '../../../components/performanceModel.js';

export function ModuleCell({ moduleKey, moduleData, attemptId, attemptStatus }) {
  if (!attemptId) {
    return (
      <div className="perf-cell" data-module={moduleKey}>
        <span className="perf-cell-empty">Not attempted</span>
      </div>
    );
  }

  const isWriting = moduleKey === 'writing';
  const score = moduleData?.score;
  const max = moduleData?.maxScore;
  const pct = percentage(score, max);
  const hasMax = max !== null && max !== undefined && Number(max) > 0;
  const hasScore = score !== null && score !== undefined;

  if (isWriting) {
    const isPending = !hasScore || attemptStatus === 'pending_review' || attemptStatus === 'in_progress';
    const isEvaluated = hasScore && attemptStatus === 'graded';

    if (!hasMax && !hasScore) {
      return (
        <div className="perf-cell" data-module={moduleKey}>
          <span className="perf-cell-empty">Not included</span>
        </div>
      );
    }

    return (
      <div className="perf-cell" data-module={moduleKey}>
        <div className="perf-cell-top">
          <span className="perf-score">
            {hasScore && hasMax ? `${score}/${max}` : 'Pending'}
          </span>
          {pct !== null && <span className="perf-band">{pct}%</span>}
        </div>
        <span className={`perf-status-badge ${isEvaluated ? 'is-evaluated' : 'is-pending'}`}>
          {isEvaluated ? 'Teacher evaluated' : 'Pending evaluation'}
        </span>
        <div className="perf-bar">
          <i style={{ width: `${pct ?? 0}%` }} />
        </div>
      </div>
    );
  }

  if (!hasMax && !hasScore) {
    return (
      <div className="perf-cell" data-module={moduleKey}>
        <span className="perf-cell-empty">—</span>
      </div>
    );
  }

  return (
    <div className="perf-cell" data-module={moduleKey}>
      <div className="perf-cell-top">
        <span className="perf-score">
          {hasScore ? `${score}/${max ?? '—'}` : 'Not scored'}
        </span>
        {pct !== null && <span className="perf-band">{pct}%</span>}
      </div>
      <div className="perf-bar">
        <i style={{ width: `${pct ?? 0}%` }} />
      </div>
    </div>
  );
}
