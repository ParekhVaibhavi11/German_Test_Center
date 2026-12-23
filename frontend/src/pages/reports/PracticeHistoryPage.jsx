import React, { useEffect, useState } from 'react';
import { ChevronRight, History } from 'lucide-react';
import { useDebounce } from '../../hooks/useDebounce.js';
import SearchToolbar from '../../components/common/SearchToolbar.jsx';
import { fetchAttemptDetail, fetchAttemptsHistory } from '../../services/api/attempts.api.js';
import AttemptResultPage, { formatElapsedDuration } from './AttemptResultPage.jsx';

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

function formatScore(value) {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return '0';
  return Number.isInteger(num) ? String(num) : String(Number(num.toFixed(2)));
}

function getStatusBadge(status) {
  if (status === 'graded') return { label: 'Graded', tone: 'green' };
  if (status === 'pending_review') return { label: 'Pending review', tone: 'amber' };
  return { label: 'In progress', tone: 'indigo' };
}

export default function PracticeHistoryView({ role = 'admin' }) {
  const isStudent = role === 'student';
  const isAdmin = role === 'admin';
  const [attempts, setAttempts] = useState([]);
  const [batches, setBatches] = useState([]);
  const [students, setStudents] = useState([]);

  const [batchId, setBatchId] = useState('');
  const [studentId, setStudentId] = useState('');
  const [mode, setMode] = useState(role === 'admin' ? 'exam' : 'all');
  const [month, setMonth] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);

  const [loading, setLoading] = useState(true);
  const [selectedAttempt, setSelectedAttempt] = useState(null);
  const [error, setError] = useState('');

  const loadHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAttemptsHistory({
        batchId,
        studentId,
        mode,
        month,
        search: debouncedSearch,
      });
      setAttempts(res.attempts || []);
      if (res.filters) {
        setBatches(res.filters.batches || []);
        setStudents(res.filters.students || []);
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to load practice history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
    const onFocus = () => loadHistory();
    window.addEventListener('focus', onFocus);
    const timer = setInterval(loadHistory, 20000);
    return () => {
      window.removeEventListener('focus', onFocus);
      clearInterval(timer);
    };
  }, [batchId, studentId, mode, month, debouncedSearch]);

  const openDetail = async (id) => {
    setError('');
    try {
      const res = await fetchAttemptDetail(id);
      setSelectedAttempt(res.attempt);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to load attempt details.');
    }
  };

  if (selectedAttempt) {
    return (
      <AttemptResultPage
        attempt={selectedAttempt}
        backLabel="Back to history"
        allowReview={isStudent}
        onBack={() => setSelectedAttempt(null)}
      />
    );
  }

  return (
    <div className="portal-panel">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">
            {isStudent ? 'Attempt history' : isAdmin ? 'Exam history' : 'Practice & exam history'}
          </h1>
          <p className="portal-page-sub">
            {isStudent
              ? 'All your practice tests and scheduled exam attempts with date, time, and scores'
              : role === 'teacher'
                ? 'Attempt data for students in your assigned batches'
                : 'Scheduled exam attempts across all batches and students'}
          </p>
        </div>
      </div>

      <SearchToolbar
        value={search}
        onChange={setSearch}
        placeholder={isStudent ? 'Search by test name...' : 'Search by student or test name...'}
      >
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
        {!isAdmin && (
          <select
            className="portal-select"
            value={mode}
            onChange={(e) => setMode(e.target.value)}
          >
            <option value="all">All modes</option>
            <option value="practice">Practice</option>
            <option value="exam">Exam</option>
          </select>
        )}
        <input
          type="month"
          className="portal-input"
          style={{ width: 160 }}
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          title="Filter by month"
        />
      </SearchToolbar>

      {error && <div className="auth-alert error">{error}</div>}

      <div className="portal-card" style={{ overflowX: 'auto' }}>
        <table className="portal-table">
          <thead>
            <tr>
              {!isStudent && <th>Student</th>}
              <th>Test Paper</th>
              <th>Mode</th>
              <th>Score</th>
              <th>{isStudent ? 'Time Taken' : 'Time & Warnings'}</th>
              <th>Status</th>
              <th>Date &amp; Time</th>
              <th style={{ width: 88 }}></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={isStudent ? 7 : 8}>Loading history...</td>
              </tr>
            ) : attempts.length === 0 ? (
              <tr>
                <td colSpan={isStudent ? 7 : 8} style={{ color: 'var(--text-muted)', padding: '24px 16px' }}>
                  <History size={18} style={{ verticalAlign: 'middle', marginRight: 8 }} />
                  No attempts found for the selected filters.
                </td>
              </tr>
            ) : (
              attempts.map((a) => {
                const badge = getStatusBadge(a.status);
                const warnings = Number(a.warning_count || 0);
                const writingText =
                  a.writing_score !== null && a.writing_score !== undefined
                    ? `${formatScore(a.writing_score)}/${formatScore(a.writing_max)}`
                    : 'Pending';
                const paperSub = [
                  !isStudent ? a.batch_name : null,
                  a.paper_level,
                ]
                  .filter(Boolean)
                  .join(' · ');

                return (
                  <tr key={a.id}>
                    {!isStudent && (
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{a.student_name}</div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{a.student_email}</div>
                      </td>
                    )}
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{a.paper_name || a.paper_id}</div>
                      {paperSub && (
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{paperSub}</div>
                      )}
                    </td>
                    <td style={{ textTransform: 'capitalize', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                      {a.mode}
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                        {formatScore(a.total_score)} / {formatScore(a.total_max)}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        Obj {formatScore(a.objective_score)}/{formatScore(a.objective_max)} · Wri {writingText}
                      </div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <div style={{ color: '#4f46e5', fontWeight: 600, fontSize: '0.82rem' }}>
                        {formatElapsedDuration(a.started_at, a.submitted_at)}
                      </div>
                      {!isStudent && (
                        <div style={{ fontSize: '0.75rem', color: warnings > 0 ? '#991b1b' : '#6b7280', fontWeight: warnings > 0 ? 600 : 400 }}>
                          {warnings} {warnings === 1 ? 'warning' : 'warnings'}
                        </div>
                      )}
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <span className={`portal-badge ${badge.tone}`}>
                        <span className="portal-status-dot" />
                        {badge.label}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '0.82rem', whiteSpace: 'nowrap' }}>
                      {formatDateTime(a.submitted_at || a.started_at)}
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button type="button" className="portal-btn-logout" onClick={() => openDetail(a.id)}>
                        View
                        <ChevronRight size={14} />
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
  );
}
