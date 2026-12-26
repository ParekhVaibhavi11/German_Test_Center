import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { dateTimeText, percentage } from '../../../components/performanceModel.js';
import { ALL_MODULES, MODULE_COLOR } from '../constants.js';

function BarList({ rows, color, empty }) {
  if (!rows.length) return <p className="perf-chart-note">{empty}</p>;
  return (
    <div className="perf-barlist">
      {rows.map((row) => (
        <div className="perf-barlist-row" key={row.key}>
          <div>
            <div className="perf-barlist-label">{row.key}</div>
            <div className="perf-barlist-track">
              <i style={{ width: `${row.accuracy}%`, background: color }} />
            </div>
          </div>
          <div className="perf-barlist-value">
            {Math.round(row.accuracy)}%
            <small>
              {row.correct}/{row.total}
            </small>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ResultOverview({
  attempt,
  moduleBreakdowns = [],
  hasWritingScore = false,
  hasSpeakingScore = false,
  speakingData = null,
  timeTaken = '—',
}) {
  const scoreMap = {};
  for (const mod of moduleBreakdowns) {
    const pct = percentage(mod.obtained, mod.max);
    if (pct !== null) scoreMap[mod.key] = pct;
  }
  if (hasWritingScore && Number(attempt?.writing_max) > 0) {
    const pct = percentage(attempt.writing_score, attempt.writing_max);
    if (pct !== null) scoreMap.writing = pct;
  }
  if (hasSpeakingScore && Number(speakingData?.maxScore ?? 25) > 0) {
    const pct = percentage(speakingData.score, speakingData.maxScore ?? 25);
    if (pct !== null) scoreMap.speaking = pct;
  }

  const barData = ALL_MODULES.filter(({ key }) => scoreMap[key] !== undefined).map(
    ({ key, label }) => ({
      key,
      label,
      pct: scoreMap[key],
    })
  );

  const allRows = moduleBreakdowns.flatMap((m) =>
    (m.rows || []).map((r) => ({ ...r, moduleLabel: m.short }))
  );

  const totals = allRows.reduce(
    (acc, row) => {
      if (typeof row.ok !== 'boolean') return acc;
      return { correct: acc.correct + (row.ok ? 1 : 0), total: acc.total + 1 };
    },
    { correct: 0, total: 0 }
  );

  const sectionMap = new Map();
  for (const row of allRows) {
    if (typeof row.ok !== 'boolean') continue;
    const sectionKey = row.section || row.moduleLabel || 'General';
    const entry = sectionMap.get(sectionKey) || { key: sectionKey, correct: 0, total: 0 };
    entry.total += 1;
    if (row.ok) entry.correct += 1;
    sectionMap.set(sectionKey, entry);
  }
  const sections = [...sectionMap.values()]
    .map((s) => ({ ...s, accuracy: s.total ? (s.correct * 100) / s.total : 0 }))
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 6);

  const donut = [
    { name: 'Correct', value: totals.correct, fill: 'var(--dark-success, #15803d)' },
    { name: 'Incorrect', value: totals.total - totals.correct, fill: '#e2e8f0' },
  ];

  return (
    <div className="perf-section">
      <div className="perf-charts">
        <div className="perf-chart">
          <h4>Score by module</h4>
          {barData.length ? (
            <div style={{ width: '100%', height: 190 }}>
              <ResponsiveContainer>
                <BarChart data={barData} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--dark-line, #eef0f4)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 12, fill: 'var(--dark-muted, #64748b)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    ticks={[0, 25, 50, 75, 100]}
                    tick={{ fontSize: 12, fill: 'var(--dark-muted, #94a3b8)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                    formatter={(value) => [`${Number(value).toFixed(1)}%`, '']}
                  />
                  <Bar dataKey="pct" radius={[6, 6, 0, 0]} barSize={44}>
                    {barData.map((row) => (
                      <Cell key={row.key} fill={MODULE_COLOR[row.key]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="perf-chart-note">No scored modules yet.</p>
          )}
        </div>

        <div className="perf-chart">
          <h4>Correct vs incorrect</h4>
          {totals.total ? (
            <>
              <div style={{ width: '100%', height: 190 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={donut}
                      dataKey="value"
                      innerRadius={54}
                      outerRadius={78}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {donut.map((slice) => (
                        <Cell key={slice.name} fill={slice.fill} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value, name) => [`${value} questions`, name]} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="perf-legend">
                <span>
                  <i style={{ background: '#15803d' }} />
                  {totals.correct} correct
                </span>
                <span>
                  <i style={{ background: 'var(--dark-accent-soft, #e2e8f0)' }} />
                  {totals.total - totals.correct} incorrect
                </span>
                <span>{Math.round((100 * totals.correct) / totals.total)}% accuracy</span>
              </div>
            </>
          ) : (
            <p className="perf-chart-note">No objective question detail for this attempt.</p>
          )}
        </div>

        <div className="perf-chart">
          <h4>Weakest sections</h4>
          <BarList
            rows={sections}
            color="var(--dark-accent, #4f46e5)"
            empty="No section-level detail for this attempt."
          />
        </div>
      </div>

      <div
        className="perf-chart"
        style={{
          marginTop: 14,
          display: 'flex',
          flexWrap: 'wrap',
          gap: '8px 24px',
          alignItems: 'center',
          fontSize: 13,
          color: 'var(--ink-soft)',
        }}
      >
        <span>
          <strong style={{ color: 'var(--ink)' }}>Started:</strong>{' '}
          {dateTimeText(attempt?.started_at)}
        </span>
        <span>
          <strong style={{ color: 'var(--ink)' }}>Submitted:</strong>{' '}
          {dateTimeText(attempt?.submitted_at)}
        </span>
        <span>
          <strong style={{ color: 'var(--ink)' }}>Time taken:</strong> {timeTaken}
        </span>
        <span>
          <strong style={{ color: 'var(--ink)' }}>Warnings:</strong>{' '}
          <span
            style={{
              color: Number(attempt?.warning_count || 0) > 0 ? 'var(--color-danger)' : 'inherit',
              fontWeight: Number(attempt?.warning_count || 0) > 0 ? 700 : 600,
            }}
          >
            {Number(attempt?.warning_count || 0)}
          </span>
        </span>
      </div>
    </div>
  );
}
