import React, { useEffect, useMemo, useState } from 'react';
import { ChevronRight, FileCheck2 } from 'lucide-react';
import SearchToolbar from '../../components/common/SearchToolbar.jsx';
import { fetchAllResults, fetchAttemptDetail } from '../../services/api/attempts.api.js';
import AttemptResultPage from './AttemptResultPage.jsx';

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

export default function ResultsOverviewView({ role = 'teacher' }) {
  const isAdmin = role === 'admin';
  const [attempts, setAttempts] = useState([]);
  const [search, setSearch] = useState('');
  const [batchFilter, setBatchFilter] = useState('');
  const [modeFilter, setModeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadResults = (silent = false) => {
      if (!silent) setLoading(true);
      fetchAllResults()
        .then((res) => setAttempts(res.attempts || []))
        .catch((err) => setError(err.response?.data?.error || err.message || 'Failed to load results.'))
        .finally(() => setLoading(false));
    };
    loadResults(false);
    const onFocus = () => loadResults(true);
    window.addEventListener('focus', onFocus);
    const timer = setInterval(() => loadResults(true), 20000);
    return () => {
      window.removeEventListener('focus', onFocus);
      clearInterval(timer);
    };
  }, []);

  const batchOptions = useMemo(() => {
    const names = new Set(attempts.map((a) => a.batch_name).filter(Boolean));
    return Array.from(names).sort();
  }, [attempts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return attempts.filter((a) => {
      if (batchFilter && (a.batch_name || '') !== batchFilter) return false;
      if (modeFilter !== 'all' && a.mode !== modeFilter) return false;
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (a.student_name || '').toLowerCase().includes(q) ||
        (a.student_email || '').toLowerCase().includes(q) ||
        (a.paper_name || a.paper_id || '').toLowerCase().includes(q)
      );
    });
  }, [attempts, search, batchFilter, modeFilter, statusFilter]);

  const openDetail = async (id) => {
    try {
      const res = await fetchAttemptDetail(id);
      setSelected(res.attempt);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to load result detail.');
    }
  };

  if (selected) {
    return <AttemptResultPage attempt={selected} onBack={() => setSelected(null)} />;
  }

  return (
    <div className="portal-panel">
      <div className="portal-page-header">
        <div className="portal-page-title-wrap">
          <div className="portal-page-icon">
            <FileCheck2 size={20} />
          </div>
          <div>
            <h1 className="portal-page-title">Results</h1>
            <p className="portal-page-sub">
              {isAdmin ? 'Student scheduled exam results' : 'Student exam and practice test results'}
            </p>
          </div>
        </div>
      </div>

      <SearchToolbar
        value={search}
        onChange={setSearch}
        placeholder="Search by student, email, or test..."
      >
        <select
          className="portal-select"
          value={batchFilter}
          onChange={(e) => setBatchFilter(e.target.value)}
        >
          <option value="">All batches</option>
          {batchOptions.map((b) => (
            <option key={b} value={b}>{b}</option>
          ))}
        </select>
        {!isAdmin && (
          <select
            className="portal-select"
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value)}
          >
            <option value="all">All modes</option>
            <option value="exam">Exam</option>
            <option value="practice">Practice</option>
          </select>
        )}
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
              <th>Student</th>
              <th>Test</th>
              <th>Batch</th>
              <th>Objective</th>
              <th>Writing</th>
              <th>Status</th>
              <th>Submitted</th>
              <th style={{ width: 96, textAlign: 'right' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8}>Loading results...</td></tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ color: 'var(--text-muted)', padding: '24px 16px' }}>
                  <FileCheck2 size={18} style={{ verticalAlign: 'middle', marginRight: 8 }} />
                  {attempts.length === 0 ? 'No results available yet.' : 'No results match your filters.'}
                </td>
              </tr>
            ) : (
              filtered.map((a) => {
                const badge = getStatusBadge(a.status);
                return (
                  <tr key={a.id}>
                    <td>
                      <div className="portal-cell-truncate" style={{ fontWeight: 600 }}>{a.student_name}</div>
                      <div className="portal-cell-truncate" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{a.student_email}</div>
                    </td>
                    <td>
                      <div className="portal-cell-truncate" style={{ fontWeight: 600 }}>{a.paper_name || a.paper_id}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{a.paper_level || ''}</div>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{a.batch_name || 'Practice'}</td>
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
