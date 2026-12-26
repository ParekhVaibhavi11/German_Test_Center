import React from 'react';

export function Metric({ label, value, foot }) {
  return (
    <div className="perf-metric">
      <div className="perf-metric-label">{label}</div>
      <div className="perf-metric-value">{value}</div>
      {foot && <div className="perf-metric-foot">{foot}</div>}
    </div>
  );
}
