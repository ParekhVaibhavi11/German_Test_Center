import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CalendarClock,
  ClipboardCheck,
  Eye,
  Layers,
  Monitor,
  PenLine,
  Users,
} from 'lucide-react';
import { apiRequest } from '../../services/api.js';
import {
  fetchAttemptsAnalysis,
  fetchDashboardStats,
  fetchWritingReviewQueue,
} from '../../services/api/attempts.api.js';
import { fetchBatchSessions } from '../../services/api/sessions.api.js';

const SERIES_COLORS = ['#2563eb', '#10b981', '#8b5cf6', '#f59e0b'];

function getInitials(name = '') {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || 'S'
  );
}

function formatSchedule(startTime, endTime) {
  if (!startTime) return 'TBA';
  const start = new Date(startTime);
  const datePart = start.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  });
  const startPart = start.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  if (!endTime) return `${datePart}, ${startPart}`;
  const end = new Date(endTime);
  const endPart = end.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${datePart}, ${startPart} - ${endPart}`;
}

function formatDate(value) {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function BatchPerformanceChart({ batches, tests, moduleAverages, mode }) {
  if (mode === 'modules') {
    const bars = [
      { label: 'Listening', pct: Math.round(moduleAverages.listening ?? 0) },
      { label: 'Reading', pct: Math.round(moduleAverages.reading ?? 0) },
      { label: 'Grammar', pct: Math.round(moduleAverages.grammar ?? 0) },
      { label: 'Writing', pct: Math.round(moduleAverages.writing ?? 0) },
    ];
    return (
      <div className="portal-progress-list" style={{ paddingTop: 6 }}>
        {bars.map((mod) => (
          <div key={mod.label}>
            <div className="portal-progress-meta">
              <span>{mod.label}</span>
              <span className="portal-progress-pct">{mod.pct}%</span>
            </div>
            <div className="portal-progress-track">
              <div className="portal-progress-fill" style={{ width: `${mod.pct}%` }} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  const topBatches = batches.slice(0, 3);
  const recentTests = tests.slice(0, 5).reverse();
  if (topBatches.length === 0 || recentTests.length === 0) {
    return (
      <div style={{ color: 'var(--text-muted)', fontSize: '0.86rem', padding: '24px 0' }}>
        Not enough graded attempts yet to plot batch trends.
      </div>
    );
  }

  const w = 440;
  const h = 190;
  const padL = 36;
  const padR = 16;
  const padT = 14;
  const padB = 28;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const xStep = recentTests.length > 1 ? innerW / (recentTests.length - 1) : 0;

  const yTicks = [0, 25, 50, 75, 100];

  const series = topBatches.map((b, idx) => {
    const color = SERIES_COLORS[idx % SERIES_COLORS.length];
    const points = recentTests.map((t, tIdx) => {
      const val =
        t.batch_id === b.batch_id
          ? Number(t.avg_percent ?? b.avg_percent ?? 0)
          : Number(b.avg_percent ?? t.avg_percent ?? 0);
      const clamped = Math.max(0, Math.min(100, val));
      const x = padL + (recentTests.length === 1 ? innerW / 2 : tIdx * xStep);
      const y = padT + innerH - (clamped / 100) * innerH;
      return { x, y, val: Math.round(clamped) };
    });
    return {
      id: b.batch_id,
      name: b.batch_name,
      color,
      points,
      polyline: points.map((p) => `${p.x},${p.y}`).join(' '),
    };
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        style={{ width: '100%', height: 190, overflow: 'visible' }}
        role="img"
        aria-label="Batch performance chart"
      >
        {yTicks.map((tick) => {
          const y = padT + innerH - (tick / 100) * innerH;
          return (
            <g key={tick}>
              <line
                x1={padL}
                y1={y}
                x2={w - padR}
                y2={y}
                stroke="var(--border-color)"
                strokeDasharray="3 3"
              />
              <text
                x={padL - 6}
                y={y + 4}
                textAnchor="end"
                fontSize="10"
                fill="var(--text-muted)"
              >
                {tick}%
              </text>
            </g>
          );
        })}

        {recentTests.map((t, idx) => {
          const x = padL + (recentTests.length === 1 ? innerW / 2 : idx * xStep);
          const label = (t.paper_name || t.session_title || `Test ${idx + 1}`).slice(0, 10);
          return (
            <text
              key={`${t.session_id || idx}-${idx}`}
              x={x}
              y={h - 6}
              textAnchor="middle"
              fontSize="10"
              fill="var(--text-muted)"
            >
              {label}
            </text>
          );
        })}

        {series.map((s) => (
          <g key={s.id}>
            {s.points.length > 1 && (
              <polyline
                fill="none"
                stroke={s.color}
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={s.polyline}
              />
            )}
            {s.points.map((p, i) => (
              <circle
                key={i}
                cx={p.x}
                cy={p.y}
                r="4"
                fill="var(--bg-surface)"
                stroke={s.color}
                strokeWidth="2.2"
              />
            ))}
          </g>
        ))}
      </svg>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 16px', paddingLeft: 6 }}>
        {series.map((s) => (
          <div
            key={s.id}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '0.78rem',
              color: 'var(--text-secondary)',
            }}
          >
            <span
              style={{
                width: 9,
                height: 9,
                borderRadius: '50%',
                background: s.color,
                display: 'inline-block',
              }}
            />
            <span>{s.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function TeacherDashboardView({ user, onNavigate }) {
  const [batches, setBatches] = useState([]);
  const [studentCount, setStudentCount] = useState(0);
  const [liveExamsCount, setLiveExamsCount] = useState(0);
  const [writingPendingCount, setWritingPendingCount] = useState(0);
  const [sessions, setSessions] = useState([]);
  const [writingQueue, setWritingQueue] = useState([]);
  const [analysisBatches, setAnalysisBatches] = useState([]);
  const [analysisTests, setAnalysisTests] = useState([]);
  const [chartMode, setChartMode] = useState('average');
  const [moduleAverages, setModuleAverages] = useState({
    listening: 0,
    reading: 0,
    grammar: 0,
    writing: 0,
  });

  const loadDashboard = useCallback(async () => {
    try {
      const [batchesRes, studentsRes, statsRes, queueRes, analysisRes] = await Promise.all([
        apiRequest('/teacher/batches').catch(() => ({ batches: [] })),
        apiRequest('/teacher/students').catch(() => ({ students: [] })),
        fetchDashboardStats().catch(() => null),
        fetchWritingReviewQueue().catch(() => ({ items: [] })),
        fetchAttemptsAnalysis().catch(() => ({ batches: [], tests: [] })),
      ]);

      const teacherBatches = batchesRes.batches || [];
      setBatches(teacherBatches);
      setStudentCount((studentsRes.students || []).length);

      if (statsRes) {
        setLiveExamsCount(statsRes.liveExamsCount ?? 0);
        setWritingPendingCount(statsRes.writingPendingCount ?? 0);
        if (statsRes.moduleAverages) {
          setModuleAverages(statsRes.moduleAverages);
        }
      }

      const rawQueue = queueRes.items || queueRes.queue || queueRes.attempts || [];
      const pendingOnly = rawQueue.filter((q) => !q.writing_graded && q.status !== 'graded');
      setWritingQueue((pendingOnly.length > 0 ? pendingOnly : rawQueue).slice(0, 4));

      setAnalysisBatches(analysisRes.batches || []);
      setAnalysisTests(analysisRes.tests || []);

      if (teacherBatches.length > 0) {
        const sessResults = await Promise.all(
          teacherBatches.slice(0, 4).map((b) =>
            fetchBatchSessions(b.id)
              .then((res) =>
                (res.sessions || []).map((s) => ({
                  ...s,
                  batch_name: s.batch_name || b.name,
                }))
              )
              .catch(() => [])
          )
        );
        const merged = sessResults
          .flat()
          .filter((s) => s.status !== 'cancelled')
          .sort((a, b) => {
            const rank = (st) => (st === 'open' ? 0 : st === 'upcoming' ? 1 : 2);
            return rank(a.status) - rank(b.status);
          });
        setSessions(merged.slice(0, 4));
      } else {
        setSessions([]);
      }
    } catch {
      // Keep previous data on transient error
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    window.addEventListener('focus', loadDashboard);
    const timer = setInterval(loadDashboard, 20000);
    return () => {
      window.removeEventListener('focus', loadDashboard);
      clearInterval(timer);
    };
  }, [loadDashboard]);

  const batchAvgById = useMemo(() => {
    const map = new Map();
    analysisBatches.forEach((b) => {
      map.set(b.batch_id, Math.round(Number(b.avg_percent ?? 0)));
    });
    return map;
  }, [analysisBatches]);

  const firstName = user?.name || 'Teacher';

  return (
    <div className="portal-panel">
      <div className="portal-page-header">
        <div>
          <div
            style={{
              fontSize: '0.72rem',
              fontWeight: 700,
              letterSpacing: '0.08em',
              color: 'var(--accent-blue)',
              textTransform: 'uppercase',
              marginBottom: 4,
            }}
          >
            TEACHER DASHBOARD
          </div>
          <h1 className="portal-page-title">Welcome back, {firstName}</h1>
          <p className="portal-page-sub">
            Here&apos;s what&apos;s happening with your batches and students in German CBT.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="portal-btn-primary"
            onClick={() => onNavigate('library')}
          >
            <BookOpen size={15} />
            Test library
          </button>
          <button
            type="button"
            className="portal-btn-outline"
            onClick={() => onNavigate('sessions')}
          >
            <Calendar size={15} />
            Exam sessions
          </button>
          <button
            type="button"
            className="portal-btn-outline"
            onClick={() => onNavigate('writing')}
          >
            <PenLine size={15} />
            Review writing
          </button>
        </div>
      </div>

      <div className="portal-kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
        <div className="portal-kpi-card" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: 'var(--accent-blue-soft)',
              color: 'var(--accent-blue)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Layers size={20} />
          </span>
          <div>
            <div className="portal-kpi-label">Assigned batches</div>
            <div className="portal-kpi-value">{batches.length}</div>
          </div>
        </div>

        <div className="portal-kpi-card" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: 'var(--accent-blue-soft)',
              color: 'var(--accent-blue)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Users size={20} />
          </span>
          <div>
            <div className="portal-kpi-label">Assigned students</div>
            <div className="portal-kpi-value">{studentCount}</div>
          </div>
        </div>

        <div className="portal-kpi-card" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: 'var(--accent-blue-soft)',
              color: 'var(--accent-blue)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Monitor size={20} />
          </span>
          <div>
            <div className="portal-kpi-label">Live exams</div>
            <div className="portal-kpi-value">{liveExamsCount}</div>
          </div>
        </div>

        <div className="portal-kpi-card" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: 'rgba(16, 185, 129, 0.14)',
              color: '#10b981',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <ClipboardCheck size={20} />
          </span>
          <div>
            <div className="portal-kpi-label">Pending evaluations</div>
            <div className="portal-kpi-value">{writingPendingCount}</div>
          </div>
        </div>
      </div>

      <div className="portal-card-grid-2" style={{ marginBottom: 20 }}>
        <div className="portal-section-card" style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <h2 className="portal-section-title" style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <CalendarClock size={17} color="var(--accent-blue)" />
              Upcoming and live exam sessions
            </h2>
            <button
              type="button"
              className="portal-back-btn"
              style={{ marginBottom: 0, fontSize: '0.8rem' }}
              onClick={() => onNavigate('sessions')}
            >
              View all sessions <ArrowRight size={13} />
            </button>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="portal-table">
              <thead>
                <tr>
                  <th>Exam</th>
                  <th>Batch</th>
                  <th>Schedule</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {sessions.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ color: 'var(--text-muted)' }}>
                      No upcoming or live sessions for your batches.
                    </td>
                  </tr>
                ) : (
                  sessions.map((s) => {
                    const isLive = s.status === 'open';
                    return (
                      <tr key={s.id}>
                        <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                          {s.title || s.paper_name || 'Exam Session'}
                        </td>
                        <td style={{ color: 'var(--text-secondary)' }}>{s.batch_name || '-'}</td>
                        <td style={{ color: 'var(--text-muted)', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                          {formatSchedule(s.start_time, s.end_time)}
                        </td>
                        <td>
                          <span className={`portal-badge ${isLive ? 'green' : 'indigo'}`}>
                            {isLive ? 'Live' : 'Upcoming'}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className={isLive ? 'portal-btn-primary' : 'portal-btn-outline'}
                            style={{ padding: '5px 10px', fontSize: '0.76rem' }}
                            onClick={() => onNavigate('sessions')}
                          >
                            {isLive ? <Monitor size={13} /> : <Eye size={13} />}
                            {isLive ? 'Monitor' : 'View'}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="portal-section-card" style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <h2 className="portal-section-title" style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <PenLine size={17} color="var(--accent-blue)" />
              Pending writing evaluations
            </h2>
            <button
              type="button"
              className="portal-back-btn"
              style={{ marginBottom: 0, fontSize: '0.8rem' }}
              onClick={() => onNavigate('writing')}
            >
              View all ({writingPendingCount}) <ArrowRight size={13} />
            </button>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="portal-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Test</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {writingQueue.length === 0 ? (
                  <tr>
                    <td colSpan={3} style={{ color: 'var(--text-muted)' }}>
                      No writing submissions awaiting evaluation.
                    </td>
                  </tr>
                ) : (
                  writingQueue.map((item) => (
                    <tr key={item.id || item.attempt_id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span className="portal-avatar" style={{ width: 28, height: 28, fontSize: '0.72rem' }}>
                            {getInitials(item.student_name)}
                          </span>
                          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                            {item.student_name || 'Student'}
                          </span>
                        </div>
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>
                        {item.paper_name || item.test_title || item.paper_id || 'Writing Test'}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="portal-btn-primary"
                          style={{ padding: '5px 10px', fontSize: '0.76rem' }}
                          onClick={() => onNavigate('writing')}
                        >
                          <PenLine size={13} />
                          Review
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="portal-card-grid-2">
        <div className="portal-section-card" style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <h2 className="portal-section-title" style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <Users size={17} color="var(--accent-blue)" />
              My batches
            </h2>
            <button
              type="button"
              className="portal-back-btn"
              style={{ marginBottom: 0, fontSize: '0.8rem' }}
              onClick={() => onNavigate('batches')}
            >
              View all batches <ArrowRight size={13} />
            </button>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="portal-table">
              <thead>
                <tr>
                  <th>Batch</th>
                  <th>Level</th>
                  <th>Students</th>
                  <th>Created</th>
                  <th>Avg Score</th>
                </tr>
              </thead>
              <tbody>
                {batches.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ color: 'var(--text-muted)' }}>
                      No batches assigned yet.
                    </td>
                  </tr>
                ) : (
                  batches.slice(0, 5).map((b) => {
                    const pct = batchAvgById.get(b.id) ?? 0;
                    return (
                      <tr key={b.id}>
                        <td style={{ fontWeight: 600, color: 'var(--accent-blue)' }}>{b.name}</td>
                        <td>
                          <span className={`portal-badge ${b.level === 'A2' ? 'indigo' : 'amber'}`}>
                            {b.level}
                          </span>
                        </td>
                        <td style={{ color: 'var(--text-secondary)' }}>{b.student_count ?? 0}</td>
                        <td style={{ color: 'var(--text-muted)', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                          {formatDate(b.created_at)}
                        </td>
                        <td style={{ minWidth: 110 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)', width: 34 }}>
                              {pct}%
                            </span>
                            <div className="portal-progress-track" style={{ flex: 1 }}>
                              <div
                                className="portal-progress-fill"
                                style={{ width: `${pct}%`, background: '#16a34a' }}
                              />
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="portal-section-card" style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <h2 className="portal-section-title" style={{ margin: 0 }}>
              Batch performance
            </h2>
            <select
              className="portal-select"
              style={{ height: 32, fontSize: '0.78rem', padding: '0 10px' }}
              value={chartMode}
              onChange={(e) => setChartMode(e.target.value)}
              aria-label="Performance view"
            >
              <option value="average">Average score</option>
              <option value="modules">Module averages</option>
            </select>
          </div>

          <BatchPerformanceChart
            batches={analysisBatches}
            tests={analysisTests}
            moduleAverages={moduleAverages}
            mode={chartMode}
          />
        </div>
      </div>
    </div>
  );
}
