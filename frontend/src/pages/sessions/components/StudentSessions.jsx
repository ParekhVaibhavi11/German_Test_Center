import React, { useEffect, useMemo, useState } from 'react';
import { CalendarClock, ClipboardList, Play } from 'lucide-react';
import SearchToolbar from '../../../components/common/SearchToolbar.jsx';
import { fetchStudentSessions } from '../../../shared/api/sessions.api.js';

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
  if (session.attempt_status === 'in_progress') return { label: 'In progress', tone: 'amber' };
  if (session.attended) return { label: 'Attended', tone: 'green' };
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
        .catch((err) =>
          setError(err.response?.data?.error || err.message || 'Failed to load assigned exams.')
        )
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
    <section className="portal-panel student-sessions-card">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Exam sessions</h1>
          <p className="portal-page-sub">All exam times are Asia/Kolkata.</p>
        </div>
      </div>
      <SearchToolbar
        value={search}
        onChange={setSearch}
        placeholder="Search by exam title or batch..."
      >
        <select
          aria-label="Session status"
          className="portal-select"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="all">All statuses</option>
          <option value="open">Open now</option>
          <option value="upcoming">Upcoming</option>
          <option value="ended">Ended</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </SearchToolbar>
      {error && (
        <div className="auth-alert error" role="alert">
          {error}
        </div>
      )}
      <div className="ud-table-wrap">
        <table className="ud-table">
          <thead>
            <tr>
              <th>Paper / batch</th>
              <th>Exam time</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4}>Loading assigned exams…</td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={4} className="ud-empty">
                  {sessions.length
                    ? 'No exams match your filters.'
                    : 'No exams scheduled for your batch yet.'}
                </td>
              </tr>
            ) : (
              filtered.map((session) => {
                const badge = getStatusBadge(session.status);
                const attendance = getAttendanceBadge(session);
                const finished = session.attended && session.attempt_status !== 'in_progress';
                const canStart =
                  session.status === 'open' && Boolean(session.paper_id) && !finished;
                const label = finished
                  ? 'Attended'
                  : session.attempt_status === 'in_progress' && session.status === 'open'
                    ? 'Resume'
                    : session.status === 'open'
                      ? 'Start exam'
                      : badge.label;
                return (
                  <tr key={session.id}>
                    <td>
                      <strong>{session.title}</strong>
                      <div className="ud-email">
                        {session.batch_name} · {session.paper_level || session.batch_level}
                      </div>
                    </td>
                    <td>
                      {formatDateTime(session.start_time)}
                      <div className="ud-email">{session.duration_minutes} minutes</div>
                    </td>
                    <td>
                      <span className={'portal-badge ' + badge.tone}>
                        <span className="portal-status-dot" />
                        {badge.label}
                      </span>
                      <div className="ud-email">{attendance.label}</div>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={canStart ? 'portal-btn-primary' : 'portal-btn-outline'}
                        disabled={!canStart}
                        onClick={() => canStart && onStartExam?.(session.paper_id, session)}
                      >
                        <Play size={14} />
                        {label}
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
