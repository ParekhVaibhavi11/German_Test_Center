import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Ban,
  CalendarClock,
  CheckCircle2,
  Clock,
  Play,
  RefreshCw,
} from 'lucide-react';
import {
  DirectorySearch,
  DirectoryTabs,
  countText,
} from '../../../components/DirectoryUI.jsx';
import { matchesAnyGermanSearch } from '../../../utils/searchNormalize.js';
import { fetchStudentSessions } from '../api/sessionsApi.js';
import './StudentSessions.css';

function formatDate(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatTime(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-GB', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

function formatRelativeDuration(diffMs) {
  const totalMinutes = Math.max(0, Math.ceil(diffMs / 60000));
  if (totalMinutes < 60) return `${totalMinutes}m`;
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours < 24) return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
}

function getSessionStatusMeta(status) {
  if (status === 'open') return { label: 'Open now', cls: 'is-active' };
  if (status === 'upcoming') return { label: 'Upcoming', cls: 'is-upcoming' };
  if (status === 'cancelled') return { label: 'Cancelled', cls: 'is-cancelled' };
  return { label: 'Ended', cls: 'is-inactive' };
}

function getAttemptMeta(session) {
  if (session.attempt_status === 'in_progress') {
    return {
      label: 'In progress',
      cls: 'is-pending',
      sub: session.attempt_started_at ? `Started ${formatTime(session.attempt_started_at)}` : '',
    };
  }
  if (session.attended) {
    return {
      label: 'Submitted',
      cls: 'is-active',
      sub: session.attempt_submitted_at
        ? `${formatDate(session.attempt_submitted_at)}, ${formatTime(session.attempt_submitted_at)}`
        : '',
    };
  }
  if (session.status === 'ended') {
    return { label: 'Missed', cls: 'is-inactive', sub: '' };
  }
  if (session.status === 'cancelled') {
    return { label: 'Not attended', cls: 'is-inactive', sub: '' };
  }
  return { label: 'Not started', cls: 'is-inactive', sub: '' };
}

export default function StudentAssignedExamsView({ onStartExam }) {
  const [sessions, setSessions] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  const loadSessions = useCallback((silent = false) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError('');
    fetchStudentSessions()
      .then((res) => setSessions(res.sessions || []))
      .catch((err) =>
        setError(err.response?.data?.error || err.message || 'Failed to load assigned exams.')
      )
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }, []);

  useEffect(() => {
    loadSessions(false);
    const onFocus = () => loadSessions(true);
    window.addEventListener('focus', onFocus);
    const pollTimer = setInterval(() => loadSessions(true), 20000);
    const clockTimer = setInterval(() => setNowMs(Date.now()), 15000);
    return () => {
      window.removeEventListener('focus', onFocus);
      clearInterval(pollTimer);
      clearInterval(clockTimer);
    };
  }, [loadSessions]);

  const counts = useMemo(() => {
    const next = { all: sessions.length, open: 0, upcoming: 0, ended: 0, cancelled: 0 };
    for (const s of sessions) {
      if (s.status && Object.prototype.hasOwnProperty.call(next, s.status)) {
        next[s.status] += 1;
      }
    }
    return next;
  }, [sessions]);

  const activeOpenSessions = useMemo(
    () =>
      sessions.filter((s) => {
        const finished = s.attended && s.attempt_status !== 'in_progress';
        return s.status === 'open' && Boolean(s.paper_id) && !finished;
      }),
    [sessions]
  );

  const filtered = useMemo(() => {
    return sessions.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      return matchesAnyGermanSearch(
        [s.title, s.batch_name, s.paper_level, s.batch_level],
        search
      );
    });
  }, [sessions, search, statusFilter]);

  const tabs = [
    { id: 'all', label: 'All', count: counts.all },
    { id: 'open', label: 'Open now', count: counts.open },
    { id: 'upcoming', label: 'Upcoming', count: counts.upcoming },
    { id: 'ended', label: 'Ended', count: counts.ended },
    { id: 'cancelled', label: 'Cancelled', count: counts.cancelled },
  ];

  const hasFilters = Boolean(search.trim()) || statusFilter !== 'all';

  return (
    <section className="ud student-sessions-page">
      <header className="ud-head">
        <div>
          <h1 className="ud-title">Exam sessions</h1>
          <p className="ud-sub">
            {countText(counts.all, 'assigned exam')} · {counts.open} open now ·{' '}
            {counts.upcoming} upcoming · times in Asia/Kolkata
          </p>
        </div>
        <button
          type="button"
          className="ss-refresh-btn"
          onClick={() => loadSessions(true)}
          disabled={loading || refreshing}
        >
          <RefreshCw size={14} className={refreshing ? 'ss-spin' : undefined} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </header>

      {!loading && activeOpenSessions.length > 0 && (
        <div className="ss-spotlight" role="region" aria-label="Active exam sessions">
          {activeOpenSessions.map((session) => {
            const isResume = session.attempt_status === 'in_progress';
            const endMs = session.end_time ? new Date(session.end_time).getTime() : NaN;
            const remainingText =
              Number.isFinite(endMs) && endMs > nowMs
                ? `Closes in ${formatRelativeDuration(endMs - nowMs)}`
                : 'Open now';
            const level = session.paper_level || session.batch_level;

            return (
              <div key={session.id} className="ss-spotlight-item">
                <div className="ss-spotlight-left">
                  <span className="ss-spotlight-eyebrow">
                    <span className="portal-status-dot" />
                    {isResume ? 'Exam in progress' : 'Exam open now'}
                  </span>
                  <h2 className="ss-spotlight-title">{session.title}</h2>
                  <div className="ss-spotlight-meta">
                    <span>{session.batch_name}</span>
                    {level && <span className="ss-level-pill">{level}</span>}
                    <span>{session.duration_minutes} min</span>
                    <span>
                      {formatTime(session.start_time)} – {formatTime(session.end_time)}
                    </span>
                    <span className="ss-countdown is-open">
                      <Clock size={12} />
                      {remainingText}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="ss-action-btn"
                  onClick={() => onStartExam?.(session.paper_id, session)}
                >
                  <Play size={14} />
                  {isResume ? 'Resume exam' : 'Start exam'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      <DirectoryTabs
        tabs={tabs}
        current={statusFilter}
        counts={counts}
        onPick={setStatusFilter}
        ariaLabel="Filter exam sessions by status"
      />

      <div className="ud-filters">
        <DirectorySearch
          value={search}
          onChange={setSearch}
          placeholder="Search by exam title, batch, or level..."
        />
        {hasFilters && (
          <button
            type="button"
            className="ud-clear"
            onClick={() => {
              setSearch('');
              setStatusFilter('all');
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      {error && (
        <div className="ss-error-bar" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="ss-refresh-btn"
            onClick={() => loadSessions(false)}
          >
            Retry
          </button>
        </div>
      )}

      <div className="ud-table-wrap">
        <table className="ud-table">
          <thead>
            <tr>
              <th scope="col">Exam</th>
              <th scope="col">Schedule</th>
              <th scope="col">Session</th>
              <th scope="col">Your attempt</th>
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5}>
                  <div className="ss-empty-box">
                    <RefreshCw size={20} className="ss-spin" />
                    <p className="ss-empty-sub">Loading assigned exams…</p>
                  </div>
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5}>
                  <div className="ss-empty-box">
                    <CalendarClock size={24} />
                    <p className="ss-empty-title">
                      {sessions.length
                        ? 'No exams match your filters'
                        : 'No exams scheduled yet'}
                    </p>
                    <p className="ss-empty-sub">
                      {sessions.length
                        ? 'Try clearing your search or switching to another status tab.'
                        : 'Exams scheduled for your batch will appear here automatically.'}
                    </p>
                    {hasFilters && sessions.length > 0 && (
                      <button
                        type="button"
                        className="ss-refresh-btn"
                        onClick={() => {
                          setSearch('');
                          setStatusFilter('all');
                        }}
                      >
                        Show all sessions
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              filtered.map((session) => {
                const statusMeta = getSessionStatusMeta(session.status);
                const attemptMeta = getAttemptMeta(session);
                const finished = session.attended && session.attempt_status !== 'in_progress';
                const canStart =
                  session.status === 'open' && Boolean(session.paper_id) && !finished;
                const level = session.paper_level || session.batch_level;

                const startMs = session.start_time ? new Date(session.start_time).getTime() : NaN;
                const endMs = session.end_time ? new Date(session.end_time).getTime() : NaN;

                let countdownNode = null;
                if (session.status === 'open' && Number.isFinite(endMs) && endMs > nowMs) {
                  countdownNode = (
                    <span className="ss-countdown is-open">
                      <Clock size={12} />
                      Closes in {formatRelativeDuration(endMs - nowMs)}
                    </span>
                  );
                } else if (
                  session.status === 'upcoming' &&
                  Number.isFinite(startMs) &&
                  startMs > nowMs
                ) {
                  countdownNode = (
                    <span className="ss-countdown">
                      <Clock size={12} />
                      Starts in {formatRelativeDuration(startMs - nowMs)}
                    </span>
                  );
                }

                return (
                  <tr key={session.id} className="ud-row">
                    <td>
                      <div className="ss-exam-title">{session.title}</div>
                      <div className="ss-exam-meta">
                        <span>{session.batch_name}</span>
                        {level && <span className="ss-level-pill">{level}</span>}
                      </div>
                    </td>
                    <td>
                      <div className="ss-schedule-date">
                        {formatDate(session.start_time)} · {formatTime(session.start_time)}
                        {session.end_time ? ` – ${formatTime(session.end_time)}` : ''}
                      </div>
                      <div className="ss-schedule-sub">
                        <span>{session.duration_minutes} min</span>
                        {countdownNode}
                      </div>
                    </td>
                    <td>
                      <span className={`ud-status ${statusMeta.cls}`}>{statusMeta.label}</span>
                    </td>
                    <td>
                      <span className={`ud-status ${attemptMeta.cls}`}>{attemptMeta.label}</span>
                      {attemptMeta.sub && (
                        <div className="ss-attempt-sub">{attemptMeta.sub}</div>
                      )}
                    </td>
                    <td>
                      {canStart ? (
                        <button
                          type="button"
                          className="ss-action-btn"
                          onClick={() => onStartExam?.(session.paper_id, session)}
                        >
                          <Play size={14} />
                          {session.attempt_status === 'in_progress' ? 'Resume' : 'Start exam'}
                        </button>
                      ) : finished ? (
                        <span className="ss-action-chip is-done">
                          <CheckCircle2 size={14} />
                          Completed
                        </span>
                      ) : session.status === 'upcoming' ? (
                        <span className="ss-action-chip is-muted">
                          <Clock size={14} />
                          Not open yet
                        </span>
                      ) : session.status === 'cancelled' ? (
                        <span className="ss-action-chip is-muted">
                          <Ban size={14} />
                          Cancelled
                        </span>
                      ) : (
                        <span className="ss-action-chip is-muted">Ended</span>
                      )}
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
