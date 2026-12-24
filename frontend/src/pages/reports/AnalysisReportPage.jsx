import React, { useEffect, useState } from 'react';
import { Award, BarChart3, CalendarClock, Layers, Printer, Users } from 'lucide-react';
import { fetchAttemptsAnalysis } from '../../services/api/attempts.api.js';

function getCurrentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function formatDateTime(value) {
  if (!value) return '-';
  return new Date(value).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export default function AnalysisReportView({ role = 'admin' }) {
  const isStudent = role === 'student';
  const [month, setMonth] = useState(getCurrentMonth);
  const [batchId, setBatchId] = useState('');
  const [studentId, setStudentId] = useState('');
  const [tab, setTab] = useState('monthly'); // 'monthly' | 'batch' | 'student'

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalysis = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAttemptsAnalysis({ month, batchId, studentId });
      setData(res);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to load analysis report.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalysis();
    const onFocus = () => loadAnalysis();
    window.addEventListener('focus', onFocus);
    const timer = setInterval(loadAnalysis, 20000);
    return () => {
      window.removeEventListener('focus', onFocus);
      clearInterval(timer);
    };
  }, [month, batchId, studentId]);

  const summary = data?.summary || {};
  const top = summary.topPerformer;
  const monthlyTests = data?.monthlyTests || [];
  const batchSummary = data?.batchSummary || [];
  const studentSummary = data?.studentSummary || [];
  const recentAttempts = data?.recentAttempts || [];
  const batches = data?.filters?.batches || [];
  const students = data?.filters?.students || [];
  const myStats = studentSummary[0] || {};

  return (
    <div className="portal-panel printable-result">
      <div className="portal-page-header">
        <div className="portal-page-title-wrap">
          <div className="portal-page-icon">
            <BarChart3 size={20} />
          </div>
          <div>
            <h1 className="portal-page-title">
              {isStudent ? 'My performance analysis' : 'Monthly test & performance analysis'}
            </h1>
            <p className="portal-page-sub">
              {isStudent
                ? 'Your monthly test report, scores, and progress'
                : role === 'teacher'
                  ? 'Batch-wise and student-wise report for your assigned batches'
                  : 'Batch-wise and student-wise report across all batches'}
            </p>
          </div>
        </div>

        <div className="no-print" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="portal-btn-primary" onClick={() => window.print()}>
            <Printer size={15} />
            Print / PDF Report
          </button>
        </div>
      </div>

      <div
        className="no-print"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          flexWrap: 'wrap',
          marginBottom: 18,
        }}
      >
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', fontWeight: 600 }}>
          Month:
          <input
            type="month"
            className="portal-input"
            style={{ width: 165 }}
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
        </label>

        {!isStudent && (
          <>
            <select
              className="portal-select"
              value={batchId}
              onChange={(e) => setBatchId(e.target.value)}
            >
              <option value="">All batches</option>
              {batches.map((b) => (
                <option key={b.id} value={String(b.id)}>
                  {b.name} ({b.level})
                </option>
              ))}
            </select>
            <select
              className="portal-select"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
            >
              <option value="">All students</option>
              {students.map((s) => (
                <option key={s.id} value={String(s.id)}>
                  {s.name}
                </option>
              ))}
            </select>
          </>
        )}
      </div>

      {error && <div className="auth-alert error">{error}</div>}

      {loading && !data ? (
        <div className="portal-section-card" style={{ color: 'var(--text-muted)' }}>
          Generating analysis report...
        </div>
      ) : isStudent ? (
        <>
          <div className="portal-kpi-grid" style={{ marginBottom: 18 }}>
            <div className="portal-kpi-card">
              <div className="portal-kpi-label">Exams Attended ({month})</div>
              <div className="portal-kpi-value">{myStats.exams_attended ?? 0}</div>
              <div className="portal-kpi-sub">Practice tests: {myStats.practice_attempts ?? 0}</div>
            </div>
            <div className="portal-kpi-card">
              <div className="portal-kpi-label">Average Score</div>
              <div className="portal-kpi-value">
                {myStats.avg_pct !== null && myStats.avg_pct !== undefined ? `${myStats.avg_pct}%` : '-'}
              </div>
              <div className="portal-kpi-sub">Across scored attempts</div>
            </div>
            <div className="portal-kpi-card">
              <div className="portal-kpi-label">Highest Score</div>
              <div className="portal-kpi-value">
                {myStats.highest_pct !== null && myStats.highest_pct !== undefined
                  ? `${myStats.highest_pct}%`
                  : '-'}
              </div>
              <div className="portal-kpi-sub">Best result in {month}</div>
            </div>
          </div>

          <div className="portal-section-card">
            <h2 className="portal-section-title">Monthly Attempt Report ({month})</h2>
            <div style={{ overflowX: 'auto' }}>
              <div className="portal-separated-wrap"><table className="portal-separated-table">
                <thead>
                  <tr>
                    <th>Date &amp; Time</th>
                    <th>Test Paper</th>
                    <th>Mode</th>
                    <th>Objective</th>
                    <th>Writing</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {recentAttempts.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ color: 'var(--text-muted)', padding: 20 }}>
                        No attempts recorded for {month}.
                      </td>
                    </tr>
                  ) : (
                    recentAttempts.map((a) => (
                      <tr key={a.id}>
                        <td style={{ whiteSpace: 'nowrap', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                          {formatDateTime(a.submitted_at || a.started_at)}
                        </td>
                        <td style={{ fontWeight: 600 }}>{a.paper_name || a.paper_id}</td>
                        <td style={{ textTransform: 'capitalize' }}>{a.mode}</td>
                        <td>{a.objective_score} / {a.objective_max}</td>
                        <td>
                          {a.writing_score !== null && a.writing_score !== undefined
                            ? `${a.writing_score} / ${a.writing_max}`
                            : 'Pending'}
                        </td>
                        <td style={{ fontWeight: 700 }}>{a.total_score} / {a.total_max}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table></div>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="portal-kpi-grid" style={{ marginBottom: 18 }}>
            <div className="portal-kpi-card">
              <div className="portal-kpi-label">Monthly Tests ({month})</div>
              <div className="portal-kpi-value">{summary.totalSessions ?? 0}</div>
              <div className="portal-kpi-sub">
                {summary.examAttempts ?? 0} exam &bull; {summary.practiceAttempts ?? 0} practice attempts
              </div>
            </div>
            <div className="portal-kpi-card">
              <div className="portal-kpi-label">Average Score</div>
              <div className="portal-kpi-value">
                {summary.avgPct !== null && summary.avgPct !== undefined ? `${summary.avgPct}%` : '-'}
              </div>
              <div className="portal-kpi-sub">Across {summary.totalAttempts ?? 0} attempts</div>
            </div>
            <div className="portal-kpi-card">
              <div className="portal-kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Award size={14} style={{ color: 'var(--accent-blue)' }} />
                Highest Marked Student
              </div>
              <div style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: 6 }}>
                {top ? top.student_name : 'No scored attempts'}
              </div>
              <div className="portal-kpi-sub">
                {top
                  ? `${top.total_score}/${top.total_max} (${top.pct}%) • ${top.paper_name}`
                  : `No attempts in ${month}`}
              </div>
            </div>
          </div>

          <div className="portal-tabs no-print" style={{ marginBottom: 14 }}>
            <button
              type="button"
              className={`portal-tab ${tab === 'monthly' ? 'active' : ''}`}
              onClick={() => setTab('monthly')}
            >
              <CalendarClock size={14} />
              Monthly Tests ({monthlyTests.length})
            </button>
            <button
              type="button"
              className={`portal-tab ${tab === 'batch' ? 'active' : ''}`}
              onClick={() => setTab('batch')}
            >
              <Layers size={14} />
              Batch-wise ({batchSummary.length})
            </button>
            <button
              type="button"
              className={`portal-tab ${tab === 'student' ? 'active' : ''}`}
              onClick={() => setTab('student')}
            >
              <Users size={14} />
              Student-wise ({studentSummary.length})
            </button>
          </div>

          {tab === 'monthly' && (
            <div className="portal-section-card">
              <h2 className="portal-section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <BarChart3 size={17} />
                Monthly Test Report — {month}
              </h2>
              <div style={{ overflowX: 'auto' }}>
                <div className="portal-separated-wrap"><table className="portal-separated-table">
                  <thead>
                    <tr>
                      <th>Date &amp; Time</th>
                      <th>Test / Session</th>
                      <th>Batch</th>
                      <th>Attended Students</th>
                      <th>Avg Score</th>
                      <th>Highest Marked Student</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyTests.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ color: 'var(--text-muted)', padding: 20 }}>
                          No scheduled tests found for {month}.
                        </td>
                      </tr>
                    ) : (
                      monthlyTests.map((t) => (
                        <tr key={t.session_id}>
                          <td style={{ whiteSpace: 'nowrap', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                            {formatDateTime(t.start_time)}
                          </td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{t.title}</div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                              {t.paper_name} ({t.paper_level || '-'})
                            </div>
                          </td>
                          <td style={{ color: 'var(--text-secondary)' }}>{t.batch_name}</td>
                          <td>
                            <span className="portal-badge indigo">
                              <span className="portal-status-dot" />
                              {t.attended_count} / {t.total_students} attended
                            </span>
                          </td>
                          <td style={{ fontWeight: 600 }}>
                            {t.avg_pct !== null && t.avg_pct !== undefined ? `${t.avg_pct}%` : '-'}
                          </td>
                          <td>
                            {t.top_student_name ? (
                              <div>
                                <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{t.top_student_name}</div>
                                <div style={{ fontSize: '0.78rem', color: '#065f46', fontWeight: 600 }}>
                                  {t.top_score}/{t.top_max} ({t.top_pct}%)
                                </div>
                              </div>
                            ) : (
                              <span style={{ color: 'var(--text-muted)' }}>-</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table></div>
              </div>
            </div>
          )}

          {tab === 'batch' && (
            <div className="portal-section-card">
              <h2 className="portal-section-title">Batch-wise Analysis — {month}</h2>
              <div style={{ overflowX: 'auto' }}>
                <div className="portal-separated-wrap"><table className="portal-separated-table">
                  <thead>
                    <tr>
                      <th>Batch</th>
                      <th>Students</th>
                      <th>Attended (Exams)</th>
                      <th>Practice Attempts</th>
                      <th>Avg Score</th>
                      <th>Highest Marked Student</th>
                    </tr>
                  </thead>
                  <tbody>
                    {batchSummary.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ color: 'var(--text-muted)', padding: 20 }}>
                          No batch data available for {month}.
                        </td>
                      </tr>
                    ) : (
                      batchSummary.map((b) => (
                        <tr key={b.batch_id}>
                          <td>
                            <div style={{ fontWeight: 600 }}>{b.batch_name}</div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{b.level}</div>
                          </td>
                          <td>{b.total_students}</td>
                          <td>
                            <span className="portal-badge green">
                              <span className="portal-status-dot" />
                              {b.attended_students} / {b.total_students}
                            </span>
                          </td>
                          <td>{b.practice_attempts}</td>
                          <td style={{ fontWeight: 600 }}>
                            {b.avg_pct !== null && b.avg_pct !== undefined ? `${b.avg_pct}%` : '-'}
                          </td>
                          <td>
                            {b.top_student_name ? (
                              <div>
                                <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{b.top_student_name}</div>
                                <div style={{ fontSize: '0.78rem', color: '#065f46', fontWeight: 600 }}>
                                  {b.top_score}/{b.top_max} ({b.top_pct}%)
                                </div>
                              </div>
                            ) : (
                              <span style={{ color: 'var(--text-muted)' }}>-</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table></div>
              </div>
            </div>
          )}

          {tab === 'student' && (
            <div className="portal-section-card">
              <h2 className="portal-section-title">Student-wise Analysis — {month}</h2>
              <div style={{ overflowX: 'auto' }}>
                <div className="portal-separated-wrap"><table className="portal-separated-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Batch</th>
                      <th>Exams Attended</th>
                      <th>Practice Tests</th>
                      <th>Avg Score</th>
                      <th>Highest %</th>
                      <th>Warnings</th>
                      <th>Last Attempt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentSummary.length === 0 ? (
                      <tr>
                        <td colSpan={8} style={{ color: 'var(--text-muted)', padding: 20 }}>
                          No student data available for {month}.
                        </td>
                      </tr>
                    ) : (
                      studentSummary.map((s) => (
                        <tr key={s.student_id}>
                          <td>
                            <div style={{ fontWeight: 600 }}>{s.student_name}</div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{s.student_email}</div>
                          </td>
                          <td style={{ color: 'var(--text-secondary)', fontSize: '0.84rem' }}>{s.batch_names || '-'}</td>
                          <td>{s.exams_attended}</td>
                          <td>{s.practice_attempts}</td>
                          <td style={{ fontWeight: 600 }}>
                            {s.avg_pct !== null && s.avg_pct !== undefined ? `${s.avg_pct}%` : '-'}
                          </td>
                          <td style={{ fontWeight: 700, color: '#065f46' }}>
                            {s.highest_pct !== null && s.highest_pct !== undefined ? `${s.highest_pct}%` : '-'}
                          </td>
                          <td>
                            <span className={`portal-badge ${s.total_warnings > 0 ? 'red' : 'gray'}`}>
                              <span className="portal-status-dot" />
                              {s.total_warnings}
                            </span>
                          </td>
                          <td style={{ whiteSpace: 'nowrap', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                            {formatDateTime(s.last_attempt_at)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table></div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
