import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock,
  Hourglass,
  MinusCircle,
  Users2,
} from 'lucide-react';
import './session-roster.css';

function Metric({ label, value, foot }) {
  return (
    <div className="perf-metric">
      <div className="perf-metric-label">{label}</div>
      <div className="perf-metric-value">{value}</div>
      {foot && <div className="perf-metric-foot">{foot}</div>}
    </div>
  );
}

function durationText(from, to) {
  const start = Date.parse(from);
  const end = typeof to === 'number' ? to : Date.parse(to);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return '—';
  const mins = Math.floor((end - start) / 60000);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
}

function sessionStatusMeta(status) {
  if (status === 'open') return { key: 'live', label: 'Open now' };
  if (status === 'upcoming') return { key: 'upcoming', label: 'Upcoming' };
  if (status === 'cancelled') return { key: 'cancelled', label: 'Cancelled' };
  return { key: 'ended', label: 'Completed' };
}

function isCompletedAttemptStatus(status) {
  return ['submitted', 'pending_review', 'graded'].includes(status);
}

function attemptStatusMeta(participant) {
  if (!participant.attempt_id) {
    return { key: 'absent', label: 'Not started', mark: 'is-ended', Icon: MinusCircle };
  }
  if (participant.attempt_status === 'graded') {
    return { key: 'submitted', label: 'Graded', mark: 'is-live', Icon: CheckCircle2 };
  }
  if (participant.attempt_status === 'pending_review') {
    return { key: 'submitted', label: 'Pending review', mark: 'is-live', Icon: CheckCircle2 };
  }
  if (participant.attempt_status === 'submitted') {
    return { key: 'submitted', label: 'Submitted', mark: 'is-live', Icon: CheckCircle2 };
  }
  return { key: 'progress', label: 'In progress', mark: 'is-progress', Icon: Hourglass };
}

export default function SessionRoster({
  session,
  batch,
  participants = [],
  loading = false,
  error = '',
  formatDateTime,
  onBack,
  onViewResult,
}) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const state = sessionStatusMeta(session.status);
  const assignedCount = participants.length;
  const startedCount = participants.filter((p) => Boolean(p.attempt_id)).length;
  const submittedCount = participants.filter((p) => isCompletedAttemptStatus(p.attempt_status)).length;
  const notStartedCount = Math.max(0, assignedCount - startedCount);
  const totalWarnings = participants.reduce((sum, p) => sum + Number(p.warning_count || 0), 0);
  const flaggedStudents = participants.filter((p) => Number(p.warning_count || 0) > 0).length;

  return (
    <div className="perf">
      <section className="perf-panel">
        <div className="perf-detail-head">
          <button type="button" className="perf-btn perf-btn-ghost" onClick={onBack}>
            <ArrowLeft size={16} /> All sessions
          </button>
          <div className="perf-detail-id">
            <h2 className="perf-detail-name">{session.title}</h2>
            <div className="perf-detail-meta">
              <span>
                <Users2 size={14} /> {batch?.name || session.batch_name || `Batch ${session.batch_id}`}
              </span>
              <span>
                <CalendarDays size={14} /> {formatDateTime(session.start_time)}
              </span>
              {session.duration_minutes ? (
                <span>
                  <Clock size={14} /> {session.duration_minutes} minutes
                </span>
              ) : null}
            </div>
          </div>
          <span className={`perf-status is-${state.key}`}>
            {state.key === 'live' && <i className="perf-live-dot" />}
            {state.label}
          </span>
        </div>

        <div className="perf-metrics">
          <Metric label="Assigned" value={assignedCount} foot="students in this session" />
          <Metric
            label="Started"
            value={startedCount}
            foot={
              assignedCount
                ? `${Math.round((100 * startedCount) / assignedCount)}% of assigned`
                : '—'
            }
          />
          <Metric
            label="Submitted"
            value={submittedCount}
            foot={
              startedCount
                ? `${Math.round((100 * submittedCount) / startedCount)}% of starters`
                : 'No attempts yet'
            }
          />
          <Metric
            label="Not started"
            value={notStartedCount}
            foot={state.key === 'upcoming' ? 'Session has not opened' : 'No attempt on record'}
          />
          <Metric
            label="Warnings"
            value={totalWarnings}
            foot={
              flaggedStudents
                ? `${flaggedStudents} ${flaggedStudents === 1 ? 'student' : 'students'} flagged`
                : 'No violations recorded'
            }
          />
        </div>
      </section>

      {error && (
        <p className="ud-error" role="alert">
          {error}
        </p>
      )}

      <section className="perf-panel">
        <div className="perf-panel-head">
          <div>
            <h3 className="perf-title">Students in this session</h3>
            <p className="perf-sub">Every assigned student, whether or not they sat the exam.</p>
          </div>
        </div>

        <div className="perf-list">
          {loading ? (
            <div className="perf-empty">
              <strong>Loading session attempts…</strong>
              <p>One moment.</p>
            </div>
          ) : participants.length === 0 ? (
            <div className="perf-empty">
              <Users2 size={26} />
              <strong>No students on this session</strong>
              <p>Nobody is currently assigned to this exam session.</p>
            </div>
          ) : (
            participants.map((p) => {
              const status = attemptStatusMeta(p);
              const isSubmitted = isCompletedAttemptStatus(p.attempt_status);

              return (
                <div className="perf-session" key={p.student_id}>
                  <div className={`perf-session-mark ${status.mark}`}>
                    <status.Icon size={18} />
                  </div>
                  <div className="perf-session-main">
                    <div className="perf-session-name">{p.student_name}</div>
                    <div className="perf-session-meta">
                      {p.attempt_id ? (
                        <>
                          <span>Started {formatDateTime(p.started_at)}</span>
                          {isSubmitted && p.submitted_at ? (
                            <span>Ended {formatDateTime(p.submitted_at)}</span>
                          ) : null}
                          <span>
                            <Clock size={12} />{' '}
                            {isSubmitted
                              ? `Took ${durationText(p.started_at, p.submitted_at)}`
                              : `${durationText(p.started_at, now)} elapsed`}
                          </span>
                        </>
                      ) : (
                        <span>No attempt recorded</span>
                      )}
                    </div>
                  </div>
                  {p.attempt_id && (
                    <span
                      className={`perf-status ${
                        Number(p.warning_count || 0) > 0 ? 'is-cancelled' : 'is-ended'
                      }`}
                      title="Fullscreen / tab-switch warnings recorded during exam"
                    >
                      <AlertTriangle size={12} />
                      {Number(p.warning_count || 0)}{' '}
                      {Number(p.warning_count || 0) === 1 ? 'warning' : 'warnings'}
                    </span>
                  )}
                  <span className={`perf-status is-${status.key}`}>{status.label}</span>
                  <div className="perf-head-actions">
                    {isSubmitted && (
                      <button
                        type="button"
                        className="perf-btn perf-btn-ghost"
                        onClick={() => onViewResult(p)}
                      >
                        <BarChart3 size={15} /> Results
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
