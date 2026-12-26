import React from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  LineChart as LineChartIcon,
} from 'lucide-react';
import { MODULES } from '../../../components/performanceModel.js';

const MODULE_LINE = {
  listening: { color: 'var(--series-listening, var(--dark-accent, #4338ca))', dash: undefined },
  reading: { color: 'var(--dark-success, #15803d)', dash: '7 4' },
  grammar: { color: 'var(--dark-info, #0284c7)', dash: '5 3 2 3' },
  writing: { color: 'var(--dark-warning, #b45309)', dash: '2 4' },
};
const OVERALL_COLOR = 'var(--dark-accent, #4338ca)';
const AXIS = { domain: [0, 100], ticks: [0, 25, 50, 75, 100] };

const pctOrDash = (value) =>
  value === null || value === undefined ? '—' : `${Number(value).toFixed(1)}%`;

function paperName(papers, testId) {
  return papers.find((paper) => paper.id === testId)?.name || testId || 'Exam';
}

function TrendTooltip({ active, payload, papers }) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div className="perf-tip">
      <p className="perf-tip-head">{paperName(papers, point.testId)}</p>
      <p className="perf-tip-sub">
        Exam {point.sitting} · {point.date}
      </p>
      {MODULES.map(({ key, label }) => (
        <p className="perf-tip-row" key={key}>
          <i style={{ background: MODULE_LINE[key].color }} />
          {label}
          <b>{pctOrDash(point[key])}</b>
        </p>
      ))}
      <p className="perf-tip-row is-total">
        Overall<b>{pctOrDash(point.overall)}</b>
      </p>
    </div>
  );
}

function Metric({ label, value, foot }) {
  return (
    <div className="perf-metric">
      <div className="perf-metric-label">{label}</div>
      <div className="perf-metric-value">{value}</div>
      {foot && <div className="perf-metric-foot">{foot}</div>}
    </div>
  );
}

export function AnalysisView({
  points,
  papers = [],
  loaded = true,
  subject = null,
  onBack = null,
}) {
  const scored = points.filter((point) => point.overall !== null);
  const latest = scored.at(-1) || null;
  const previous = scored.at(-2) || null;
  const best = scored.length ? Math.max(...scored.map((point) => point.overall)) : null;
  const change = latest && previous ? Number((latest.overall - previous.overall).toFixed(1)) : null;
  const Direction =
    change === null || change === 0 ? ArrowRight : change > 0 ? ArrowUpRight : ArrowDownRight;

  const back = onBack && (
    <button type="button" className="perf-ph-back" onClick={onBack}>
      <ChevronLeft size={18} aria-hidden="true" /> All students
    </button>
  );

  if (!points.length) {
    return (
      <div className="perf">
        {back}
        <section className="perf-panel">
          <div className="perf-panel-head">
            <div>
              <h2 className="perf-title">{subject || 'Analysis'}</h2>
              <p className="perf-sub">
                {subject
                  ? `How ${subject}'s scores move across the exams they sit. Practice is not counted here.`
                  : 'How your scores move across the exams you sit. Practice is not counted here.'}
              </p>
            </div>
          </div>
          <div className="perf-empty">
            <LineChartIcon size={26} />
            <strong>{loaded ? 'No exam results yet' : 'Loading exams…'}</strong>
            <p>
              {loaded
                ? subject
                  ? 'Their first completed exam starts this graph, and every exam after it adds a point.'
                  : 'Your first scheduled exam will start this graph, and every exam after it adds a point.'
                : 'One moment.'}
            </p>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="perf">
      {back}
      <section className="perf-panel">
        <div className="perf-panel-head">
          <div>
            <h2 className="perf-title">{subject || 'Analysis'}</h2>
            <p className="perf-sub">
              {subject
                ? `Every exam ${subject} has sat, oldest first. Each completed exam adds a point. Practice is not counted here.`
                : 'Every exam you have sat, oldest first. Each exam you complete adds a point. Practice is not counted here.'}
            </p>
          </div>
        </div>
        <div className="perf-metrics">
          <Metric label="Exams sat" value={points.length} foot="scheduled exams only" />
          <Metric
            label="Latest overall"
            value={pctOrDash(latest?.overall)}
            foot={latest ? latest.date : 'not scored yet'}
          />
          <Metric label="Best overall" value={pctOrDash(best)} foot="highest so far" />
          <Metric
            label="Since last exam"
            value={
              <span
                className={`perf-delta is-${change === null || change === 0 ? 'flat' : change > 0 ? 'up' : 'down'}`}
              >
                <Direction size={18} />
                {change === null ? '—' : `${change > 0 ? '+' : ''}${change.toFixed(1)}%`}
              </span>
            }
            foot={previous ? `previous ${pctOrDash(previous.overall)}` : 'no earlier exam yet'}
          />
        </div>
      </section>

      <section className="perf-panel">
        <div className="perf-panel-head">
          <div>
            <h2 className="perf-title">Overall score by exam</h2>
            <p className="perf-sub">
              The combined percentage across all scored modules in each sitting, on a 0–100% scale.
            </p>
          </div>
        </div>
        <div className="perf-section">
          <div className="perf-chart-frame">
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={points} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--dark-line, #eef0f4)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12, fill: 'var(--dark-muted, #64748b)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  {...AXIS}
                  tick={{ fontSize: 12, fill: 'var(--dark-muted, #94a3b8)' }}
                  axisLine={false}
                  tickLine={false}
                />
                {best !== null && (
                  <ReferenceLine y={best} stroke="var(--dark-line, #cbd5e1)" strokeDasharray="4 4" />
                )}
                <Tooltip
                  content={<TrendTooltip papers={papers} />}
                  cursor={{ stroke: 'var(--dark-line, #cbd5e1)', strokeWidth: 1 }}
                />
                <Line
                  type="linear"
                  dataKey="overall"
                  name="Overall"
                  stroke={OVERALL_COLOR}
                  strokeWidth={2}
                  dot={{ r: 4, strokeWidth: 2, fill: '#ffffff' }}
                  activeDot={{ r: 6 }}
                  connectNulls
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="perf-chart-note">
            {points.length === 1
              ? 'One exam so far — the line grows with the next one.'
              : `${points.length} exams plotted in the order they were sat. Hover a point for its paper, date and module scores; the dashed line marks the best overall, ${pctOrDash(best)}.`}
          </p>
        </div>
      </section>

      <section className="perf-panel">
        <div className="perf-panel-head">
          <div>
            <h2 className="perf-title">Score by module</h2>
            <p className="perf-sub">
              The same exams, split into Listening, Reading, Grammar and Writing.
            </p>
          </div>
        </div>
        <div className="perf-section">
          <div className="perf-chart-frame">
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={points} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--dark-line, #eef0f4)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 12, fill: 'var(--dark-muted, #64748b)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  {...AXIS}
                  tick={{ fontSize: 12, fill: 'var(--dark-muted, #94a3b8)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  content={<TrendTooltip papers={papers} />}
                  cursor={{ stroke: 'var(--dark-line, #cbd5e1)', strokeWidth: 1 }}
                />
                <Legend
                  iconType="plainline"
                  wrapperStyle={{ fontSize: 12 }}
                  formatter={(value) => (
                    <span style={{ color: 'var(--dark-secondary, #475569)' }}>{value}</span>
                  )}
                />
                {MODULES.map(({ key, label }) => (
                  <Line
                    key={key}
                    type="linear"
                    dataKey={key}
                    name={label}
                    stroke={MODULE_LINE[key].color}
                    strokeDasharray={MODULE_LINE[key].dash}
                    strokeWidth={2}
                    dot={{ r: 4, strokeWidth: 2, fill: '#ffffff' }}
                    activeDot={{ r: 6 }}
                    connectNulls
                    isAnimationActive={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="perf-chart-note">
            A module with no score in an exam leaves a gap; Writing appears once it has been
            evaluated.
          </p>
        </div>
      </section>

      <section className="perf-panel">
        <div className="perf-panel-head">
          <div>
            <h2 className="perf-title">Every exam, in order</h2>
            <p className="perf-sub">The same figures as the graphs above, exam by exam.</p>
          </div>
        </div>
        <div className="perf-table-wrap">
          <table className="perf-table">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Exam</th>
                <th scope="col">Date</th>
                {MODULES.map(({ key, label }) => (
                  <th scope="col" key={key}>
                    {label}
                  </th>
                ))}
                <th scope="col">Overall</th>
              </tr>
            </thead>
            <tbody>
              {[...points].reverse().map((point) => (
                <tr key={point.key}>
                  <td>{point.sitting}</td>
                  <td>{paperName(papers, point.testId)}</td>
                  <td>{point.date}</td>
                  {MODULES.map(({ key }) => (
                    <td key={key}>{pctOrDash(point[key])}</td>
                  ))}
                  <td>
                    <b>{pctOrDash(point.overall)}</b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
