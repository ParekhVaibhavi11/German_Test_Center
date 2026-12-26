import React from 'react';
import { percentage } from '../../../components/performanceModel.js';

export function ScoreRing({ score, maximum, label = 'Objective' }) {
  const value = percentage(score, maximum);
  return <div className="perf-ring" style={{ '--ring': value === null ? 0 : Math.max(0, Math.min(100, value)), '--ring-color': 'var(--brand-mid)' }} aria-label={`${label}: ${value === null ? 'Unavailable' : `${value}%`}`}><div><div className="perf-ring-value">{value === null ? '—' : `${value}%`}</div><div className="perf-ring-label">{label}</div></div></div>;
}
