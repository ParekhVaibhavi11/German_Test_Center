import React from 'react';
import { BadgeCheck, Clock3 } from 'lucide-react';
import { dateText, percentage } from '../../../components/performanceModel.js';

export function StatusBadge({ status, evaluatedAt = null, showDate = false }) {
  if (!status || status === 'none') return null;
  const isEvaluated = status === 'evaluated';
  const Icon = isEvaluated ? BadgeCheck : Clock3;
  const label = isEvaluated ? 'Teacher evaluated' : 'Pending evaluation';
  const dateLabel = showDate && evaluatedAt ? dateText(evaluatedAt) : null;

  return (
    <span
      className={`perf-status-badge ${isEvaluated ? 'is-evaluated' : 'is-pending'}`}
      title={dateLabel ? `${label} · ${dateLabel}` : label}
    >
      <Icon size={11} /> {label}
      {dateLabel && dateLabel !== '—' && <small> · {dateLabel}</small>}
    </span>
  );
}

export function ScoreRing({ score, maximum, label = 'Overall' }) {
  const value = percentage(score, maximum);
  return (
    <div
      className="perf-ring"
      style={{
        '--ring': value === null ? 0 : Math.max(0, Math.min(100, value)),
        '--ring-color': 'var(--brand-mid)',
      }}
      aria-label={`${label}: ${value === null ? 'Unavailable' : `${value}%`}`}
    >
      <div>
        <div className="perf-ring-value">{value === null ? '—' : `${Math.round(value)}%`}</div>
        <div className="perf-ring-label">{label}</div>
      </div>
    </div>
  );
}
