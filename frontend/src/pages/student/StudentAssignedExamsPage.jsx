import React, { useEffect, useMemo, useState } from 'react';
import { CalendarClock, ClipboardList, Play } from 'lucide-react';
import SearchToolbar from '../../components/common/SearchToolbar.jsx';
import { fetchStudentSessions } from '../../services/api/sessions.api.js';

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
  if (status === 'open') return { label: 'Open now', tone: 'green' };
  if (status === 'upcoming') return { label: 'Upcoming', tone: 'indigo' };
  if (status === 'cancelled') return { label: 'Cancelled', tone: 'red' };
  return { label: 'Ended', tone: 'gray' };
}

function getAttendanceBadge(session) {
  if (session.attended) return { label: 'Attended', tone: 'green' };
  if (session.attempt_status === 'in_progress') return { label: 'In progress', tone: 'amber' };
  return { label: 'Not attended', tone: 'gray' };
}

export default function StudentAssignedExamsView({ onStartExam }) {
  const [sessions, setSessions] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadSessions = (silent = false) => {
      if (!silent) setLoading(true);
      fetchStudentSessions()
        .then((res) => setSessions(res.sessions || []))
        .catch((err) => setError(err.response?.data?.error || err.message || 'Failed to load assigned exams.'))
        .finally(() => setLoading(false));
    };
    loadSessions(false);
    const onFocus = () => loadSessions(true);
    window.addEventListener('focus', onFocus);
    const timer = setInterval(() => loadSessions(true), 20000);
    return () => {
      window.removeEventListener('focus', onFocus);
      clearInterval(timer);
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sessions.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (s.title || '').toLowerCase().includes(q) ||
        (s.batch_name || '').toLowerCase().includes(q) ||
        (s.paper_level || '').toLowerCase().includes(q)
      );
    });
  }, [sessions, search, statusFilter]);

  return (
    <div className="portal-panel">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Assigned exams</h1>
          <p className="portal-page-sub">
            Scheduled exams for your batch &bull; times in Asia/Kolkata
          </p>
        </div>
      </div>

      <SearchToolbar
        value={search}
        onChange={setSearch}
        placeholder="Search by exam title or batch..."
      >
        <select
          className="portal-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All statuses</option>
          <option value="open">Open now</option>
          <option value="upcoming">Upcoming</option>
          <option value="ended">Ended</option>
        </select>
      </SearchToolbar>

      {error && <div className="auth-alert error">{error}</div>}

      <div className="portal-card">
        <table className="portal-table">
          <thead>
            <tr>
              <th>Exam</th>
              <th>Batch</th>
              <th>Starts</th>
              <th>Length</th>
              <th>Status</th>
              <th>Attendance</th>
              <th style={{ width: 135 }}></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7}>Loading assigned exams...</td></tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ color: 'var(--text-muted)', padding: '24px 16px' }}>
                  <CalendarClock size={18} style={{ verticalAlign: 'middle', marginRight: 8 }} />
                  {sessions.length === 0 ? 'No exams scheduled for your batch yet.' : 'No exams match your filters.'}
                </td>
              </tr>
            ) : (
              filtered.map((s) => {
                const badge = getStatusBadge(s.status);
                const att = getAttendanceBadge(s);
                const canStart = s.status === 'open' && Boolean(s.paper_id) && !s.attended;
                const actionLabel = s.attended
                  ? 'Attended'
                  : s.attempt_status === 'in_progress' && s.status === 'open'
                    ? 'Resume'
                    : s.status === 'open'
                      ? 'Start exam'
                      : badge.label;
                return (
                  <tr key={s.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <span className="portal-paper-icon">
                          <ClipboardList size={16} />
                        </span>
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{s.title}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            {s.paper_level || s.batch_level}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{s.batch_name}</td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', whiteSpace: 'nowrap' }}>
                      {formatDateTime(s.start_time)}
                    </td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                      {s.duration_minutes} min
                    </td>
                    <td>
                      <span className={`portal-badge ${badge.tone}`}>
                        <span className="portal-status-dot" />
                        {badge.label}
                      </span>
                    </td>
                    <td>
                      <span className={`portal-badge ${att.tone}`}>
                        <span className="portal-status-dot" />
                        {att.label}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className={canStart ? 'portal-btn-primary' : 'portal-btn-outline'}
                        disabled={!canStart}
                        onClick={() => canStart && onStartExam?.(s.paper_id, s)}
                      >
                        <Play size={14} />
                        {actionLabel}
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
