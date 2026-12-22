import React, { useEffect, useState } from 'react';
import { ChevronRight, FileCheck2 } from 'lucide-react';
import { fetchAllResults, fetchAttemptDetail } from '../exam/api/attempts.api.js';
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

export default function ResultsOverviewView() {
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    fetchAllResults()
      .then((res) => setAttempts(res.attempts || []))
      .catch((err) => setError(err.response?.data?.error || err.message || 'Failed to load results.'))
      .finally(() => setLoading(false));
  }, []);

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
        <div>
          <h1 className="portal-page-title">Results</h1>
          <p className="portal-page-sub">Student exam and practice test results</p>
        </div>
      </div>

      {error && <div className="auth-alert error">{error}</div>}

      <div className="portal-card">
        <table className="portal-table">
          <thead>
            <tr>
              <th>Student</th>
              <th>Test</th>
              <th>Batch</th>
              <th>Objective</th>
              <th>Writing</th>
              <th>Status</th>
              <th>Submitted</th>
              <th style={{ width: 100 }}></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8}>Loading results...</td></tr>
            ) : attempts.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ color: '#6b7280', padding: '24px 16px' }}>
                  <FileCheck2 size={18} style={{ verticalAlign: 'middle', marginRight: 8 }} />
                  No results available yet.
                </td>
              </tr>
            ) : (
              attempts.map((a) => {
                const badge = getStatusBadge(a.status);
                return (
                  <tr key={a.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{a.student_name}</div>
                      <div style={{ fontSize: '0.78rem', color: '#6b7280' }}>{a.student_email}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{a.paper_name || a.paper_id}</div>
                      <div style={{ fontSize: '0.78rem', color: '#6b7280' }}>{a.paper_level || ''}</div>
                    </td>
                    <td style={{ color: '#4b5563' }}>{a.batch_name || 'Practice'}</td>
                    <td style={{ fontWeight: 600 }}>
                      {a.objective_score ?? 0} / {a.objective_max ?? 0}
                    </td>
                    <td style={{ color: '#4b5563' }}>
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
                    <td style={{ color: '#6b7280', fontSize: '0.82rem', whiteSpace: 'nowrap' }}>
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
