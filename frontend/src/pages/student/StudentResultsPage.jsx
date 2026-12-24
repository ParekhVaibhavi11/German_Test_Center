import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, ChevronRight, FileCheck2 } from 'lucide-react';
import SearchToolbar from '../../components/common/SearchToolbar.jsx';
import { fetchAttemptDetail, fetchMyAttempts } from '../../services/api/attempts.api.js';
import AttemptResultPage from '../reports/AttemptResultPage.jsx';
import StudentPaperReviewPage from './StudentPaperReviewPage.jsx';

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

function getStatusBadge(status) {
  if (status === 'graded') return { label: 'Graded', tone: 'green' };
  if (status === 'pending_review') return { label: 'Pending review', tone: 'amber' };
  return { label: 'In progress', tone: 'indigo' };
}

export default function StudentResultsView() {
  const [attempts, setAttempts] = useState([]);
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [reviewAttemptId, setReviewAttemptId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadAttempts = (silent = false) => {
      if (!silent) setLoading(true);
      fetchMyAttempts()
        .then((res) => setAttempts(res.attempts || []))
        .catch((err) => setError(err.response?.data?.error || err.message || 'Failed to load results.'))
        .finally(() => setLoading(false));
    };
    loadAttempts(false);
    const onFocus = () => loadAttempts(true);
    window.addEventListener('focus', onFocus);
    const timer = setInterval(() => loadAttempts(true), 20000);
    return () => {
      window.removeEventListener('focus', onFocus);
      clearInterval(timer);
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return attempts.filter((a) => {
      if (modeFilter !== 'all' && a.mode !== modeFilter) return false;
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (a.paper_name || a.paper_id || '').toLowerCase().includes(q) ||
        (a.paper_level || '').toLowerCase().includes(q)
      );
    });
  }, [attempts, search, modeFilter, statusFilter]);

  const openDetail = async (id) => {
    try {
      const res = await fetchAttemptDetail(id);
      setSelected(res.attempt);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to load result detail.');
    }
  };

  if (reviewAttemptId) {
    return (
      <StudentPaperReviewPage
        attemptId={reviewAttemptId}
        onBack={() => setReviewAttemptId(null)}
      />
    );
  }

  if (selected) {
    return (
      <AttemptResultPage
        attempt={selected}
        backLabel="Back to results"
        allowReview
        onBack={() => setSelected(null)}
      />
    );
  }

  return (
    <div className="portal-panel">
      <div className="portal-page-header">
        <div className="portal-page-title-wrap">
          <div className="portal-page-icon">
            <FileCheck2 size={20} />
          </div>
          <div>
            <h1 className="portal-page-title">My results</h1>
            <p className="portal-page-sub">Your completed exams and full practice test attempts</p>
          </div>
        </div>
      </div>

      <SearchToolbar
        value={search}
        onChange={setSearch}
        placeholder="Search by test name..."
      >
        <select
          className="portal-select"
          value={modeFilter}
          onChange={(e) => setModeFilter(e.target.value)}
        >
          <option value="all">All modes</option>
          <option value="exam">Exam</option>
          <option value="practice">Practice</option>
        </select>
        <select
          className="portal-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All statuses</option>
          <option value="graded">Graded</option>
          <option value="pending_review">Pending review</option>
          <option value="in_progress">In progress</option>
        </select>
      </SearchToolbar>

      {error && <div className="auth-alert error">{error}</div>}

      <div className="portal-separated-wrap">
        <table className="portal-separated-table">
          <thead>
            <tr>
              <th>Test</th>
              <th>Mode</th>
              <th>Objective</th>
              <th>Writing</th>
              <th>Status</th>
              <th>Submitted</th>
              <th style={{ width: 140, textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7}>Loading results...</td></tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ color: 'var(--text-muted)', padding: '24px 16px' }}>
                  <FileCheck2 size={18} style={{ verticalAlign: 'middle', marginRight: 8 }} />
                  {attempts.length === 0 ? 'No results yet.' : 'No results match your filters.'}
                </td>
              </tr>
            ) : (
              filtered.map((a) => {
                const badge = getStatusBadge(a.status);
                return (
                  <tr key={a.id}>
                    <td>
                      <div className="portal-cell-truncate" style={{ fontWeight: 600 }}>{a.paper_name || a.paper_id}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{a.paper_level || ''}</div>
                    </td>
                    <td style={{ textTransform: 'capitalize' }}>
                      <span className="portal-badge indigo">{a.mode}</span>
                    </td>
                    <td style={{ fontWeight: 600 }}>
                      {a.objective_score ?? 0} / {a.objective_max ?? 0}
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>
                      {a.writing_score !== null && a.writing_score !== undefined
                        ? `${a.writing_score} / ${a.writing_max ?? 0}`
                        : 'Pending'}
                    </td>
                    <td>
                      <span className={`portal-badge ${badge.tone}`}>
                        <span className="portal-status-dot" />
                        {badge.label}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                      {formatDateTime(a.submitted_at || a.started_at)}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        {a.status !== 'in_progress' && (
                          <button
                            type="button"
                            className="portal-btn-outline"
                            style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                            onClick={() => setReviewAttemptId(a.id)}
                          >
                            <BookOpen size={13} />
                            Review
                          </button>
                        )}
                        <button type="button" className="portal-btn-logout" onClick={() => openDetail(a.id)}>
                          View
                          <ChevronRight size={14} />
                        </button>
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
  );
}
