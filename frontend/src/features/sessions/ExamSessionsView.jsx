import React, { useEffect, useState } from 'react';
import {
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Layers,
  MoreVertical,
  Users,
  XCircle,
} from 'lucide-react';
import { useDebounce } from '../../hooks/useDebounce.js';
import SearchToolbar from '../../components/common/SearchToolbar.jsx';
import ScheduleExamModal from './ScheduleExamModal.jsx';
import {
  cancelExamSession,
  fetchBatchSessions,
  fetchParticipantResult,
  fetchSessionBatches,
  fetchSessionParticipants,
} from './api/sessions.api.js';

function formatDateTime(value) {
  if (!value) return 'Nothing scheduled';
  const d = new Date(value);
  return d.toLocaleString('en-GB', {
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

function getAttendanceBadge(status) {
  if (status === 'attended') return { label: 'Attended', tone: 'green' };
  if (status === 'in_progress') return { label: 'In progress', tone: 'amber' };
  return { label: 'Not attended', tone: 'gray' };
}

export default function ExamSessionsView() {
  const [batches, setBatches] = useState([]);
  const [batchSearch, setBatchSearch] = useState('');
  const debouncedBatchSearch = useDebounce(batchSearch, 250);
  const [loadingBatches, setLoadingBatches] = useState(true);

  const [selectedBatch, setSelectedBatch] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [counts, setCounts] = useState({ all: 0, upcoming: 0, open: 0, ended: 0, cancelled: 0 });
  const [statusTab, setStatusTab] = useState('all');
  const [sessionSearch, setSessionSearch] = useState('');
  const debouncedSessionSearch = useDebounce(sessionSearch, 250);
  const [loadingSessions, setLoadingSessions] = useState(false);

  // Participants & Result sub-pages
  const [selectedSession, setSelectedSession] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [loadingParticipants, setLoadingParticipants] = useState(false);

  const [selectedResult, setSelectedResult] = useState(null);
  const [loadingResult, setLoadingResult] = useState(false);

  const [showSchedule, setShowSchedule] = useState(false);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [error, setError] = useState('');

  const loadBatches = async (search = debouncedBatchSearch) => {
    setLoadingBatches(true);
    setError('');
    try {
      const data = await fetchSessionBatches(search);
      setBatches(data.batches || []);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to load batches.');
    } finally {
      setLoadingBatches(false);
    }
  };

  const loadBatchSessions = async (batchId, status = statusTab, search = debouncedSessionSearch) => {
    setLoadingSessions(true);
    setError('');
    try {
      const data = await fetchBatchSessions(batchId, { status, search });
      setSessions(data.sessions || []);
      setCounts(data.counts || { all: 0, upcoming: 0, open: 0, ended: 0, cancelled: 0 });
      if (data.batch) setSelectedBatch(data.batch);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to load exam sessions.');
    } finally {
      setLoadingSessions(false);
    }
  };

  const openParticipantsView = async (session) => {
    setOpenMenuId(null);
    setSelectedSession(session);
    setSelectedResult(null);
    setLoadingParticipants(true);
    setError('');
    try {
      const data = await fetchSessionParticipants(session.id);
      if (data.session) setSelectedSession(data.session);
      setParticipants(data.participants || []);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to load participants.');
    } finally {
      setLoadingParticipants(false);
    }
  };

  const openStudentResult = async (participant) => {
    if (!selectedSession) return;
    setLoadingResult(true);
    setError('');
    try {
      const data = await fetchParticipantResult(selectedSession.id, participant.student_id);
      setSelectedResult(data);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to load student result.');
    } finally {
      setLoadingResult(false);
    }
  };

  useEffect(() => {
    if (!selectedBatch) {
      loadBatches(debouncedBatchSearch);
    }
  }, [debouncedBatchSearch, selectedBatch]);

  useEffect(() => {
    if (selectedBatch && !selectedSession) {
      loadBatchSessions(selectedBatch.id, statusTab, debouncedSessionSearch);
    }
  }, [selectedBatch?.id, statusTab, debouncedSessionSearch, selectedSession]);

  const handleCancel = async (sessionId) => {
    setOpenMenuId(null);
    setError('');
    try {
      await cancelExamSession(sessionId);
      if (selectedBatch) loadBatchSessions(selectedBatch.id);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to cancel exam session.');
    }
  };

  // Page 4: Particular student's exam result
  if (selectedResult || loadingResult) {
    const r = selectedResult?.result;
    const s = selectedResult?.session || selectedSession;
    return (
      <div className="portal-panel">
        <button
          type="button"
          className="portal-back-btn"
          style={{ color: '#4f46e5', paddingLeft: 0, marginBottom: 10 }}
          onClick={() => setSelectedResult(null)}
        >
          <ChevronLeft size={15} />
          Back to attendees
        </button>

        {loadingResult ? (
          <div style={{ padding: 24, color: '#6b7280' }}>Loading student result...</div>
        ) : (
          <>
            <div className="portal-page-header">
              <div>
                <h1 className="portal-page-title">{r.student_name}</h1>
                <p className="portal-page-sub">
                  {r.student_email} &bull; {s?.title}
                </p>
              </div>
              <span className="portal-badge green">
                <span className="portal-status-dot" />
                {r.attempt_status || 'submitted'}
              </span>
            </div>

            {error && <div className="auth-alert error">{error}</div>}

            <div className="portal-kpi-grid" style={{ marginBottom: 18 }}>
              <div className="portal-kpi-card">
                <div className="portal-user-sub">Objective Score</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: 4 }}>
                  {r.objective_score ?? 0} / {r.objective_max ?? 0}
                </div>
              </div>
              <div className="portal-kpi-card">
                <div className="portal-user-sub">Writing Score</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: 4 }}>
                  {r.writing_score !== null && r.writing_score !== undefined
                    ? `${r.writing_score} / ${r.writing_max ?? 0}`
                    : 'Pending review'}
                </div>
              </div>
              <div className="portal-kpi-card">
                <div className="portal-user-sub">Exam Window</div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, marginTop: 6 }}>
                  Start: {formatDateTime(r.started_at || s?.start_time)}
                </div>
                <div style={{ fontSize: '0.85rem', color: '#6b7280', marginTop: 2 }}>
                  End: {formatDateTime(r.submitted_at || s?.end_time)}
                </div>
              </div>
            </div>

            <div className="portal-section-card">
              <div style={{ fontWeight: 600, marginBottom: 6 }}>Writing Feedback</div>
              <div style={{ color: r.writing_feedback ? '#111827' : '#6b7280', fontSize: '0.9rem' }}>
                {r.writing_feedback || 'No writing feedback recorded yet.'}
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  // Page 3: Session attendees list
  if (selectedSession) {
    const sBadge = getStatusBadge(selectedSession.status);
    const attendedCount = participants.filter((p) => p.attendance_status === 'attended').length;
    return (
      <div className="portal-panel">
        <button
          type="button"
          className="portal-back-btn"
          style={{ color: '#4f46e5', paddingLeft: 0, marginBottom: 10 }}
          onClick={() => {
            setSelectedSession(null);
            setParticipants([]);
          }}
        >
          <ChevronLeft size={15} />
          Back to {selectedBatch?.name || 'sessions'}
        </button>

        <div className="portal-page-header">
          <div>
            <h1 className="portal-page-title">{selectedSession.title}</h1>
            <p className="portal-page-sub">
              Start: {formatDateTime(selectedSession.start_time)} &bull; End:{' '}
              {formatDateTime(selectedSession.end_time)} &bull; {attendedCount} / {participants.length} attended
            </p>
          </div>
          <span className={`portal-badge ${sBadge.tone}`}>
            <span className="portal-status-dot" />
            {sBadge.label}
          </span>
        </div>

        {error && <div className="auth-alert error">{error}</div>}

        <div className="portal-card">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Attendance</th>
                <th>Started</th>
                <th>Submitted</th>
                <th>Score</th>
                <th style={{ width: 130 }}></th>
              </tr>
            </thead>
            <tbody>
              {loadingParticipants ? (
                <tr><td colSpan={6}>Loading attendees...</td></tr>
              ) : participants.length === 0 ? (
                <tr><td colSpan={6}>No students in this batch.</td></tr>
              ) : (
                participants.map((p) => {
                  const att = getAttendanceBadge(p.attendance_status);
                  const canViewResult = p.attendance_status === 'attended' && Boolean(p.attempt_id);
                  const scoreText =
                    p.attempt_id !== null && p.attempt_id !== undefined
                      ? `${p.objective_score ?? 0} / ${p.objective_max ?? 0}`
                      : '-';
                  return (
                    <tr key={p.student_id}>
                      <td>
                        <div style={{ fontWeight: 600, color: '#111827' }}>{p.student_name}</div>
                        <div style={{ fontSize: '0.78rem', color: '#6b7280' }}>{p.student_email}</div>
                      </td>
                      <td>
                        <span className={`portal-badge ${att.tone}`}>
                          <span className="portal-status-dot" />
                          {att.label}
                        </span>
                      </td>
                      <td style={{ color: '#4b5563', fontSize: '0.82rem', whiteSpace: 'nowrap' }}>
                        {p.started_at ? formatDateTime(p.started_at) : '-'}
                      </td>
                      <td style={{ color: '#4b5563', fontSize: '0.82rem', whiteSpace: 'nowrap' }}>
                        {p.submitted_at ? formatDateTime(p.submitted_at) : '-'}
                      </td>
                      <td style={{ color: '#111827', fontWeight: 600, fontSize: '0.85rem' }}>
                        {scoreText}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className={canViewResult ? 'portal-btn-logout' : 'portal-btn-outline'}
                          disabled={!canViewResult}
                          onClick={() => canViewResult && openStudentResult(p)}
                        >
                          {canViewResult ? (
                            <>
                              View result
                              <ChevronRight size={14} />
                            </>
                          ) : (
                            'No result'
                          )}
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

  // Page 2: Batch sessions list
  if (selectedBatch) {
    return (
      <div className="portal-panel">
        <button
          type="button"
          className="portal-back-btn"
          style={{ color: '#4f46e5', paddingLeft: 0, marginBottom: 10 }}
          onClick={() => {
            setSelectedBatch(null);
            setStatusTab('all');
            setSessionSearch('');
          }}
        >
          <ChevronLeft size={15} />
          All batches
        </button>

        <div className="portal-page-header">
          <div>
            <h1 className="portal-page-title">{selectedBatch.name}</h1>
            <p className="portal-page-sub">
              {counts.all} {counts.all === 1 ? 'exam' : 'exams'} &bull; {counts.upcoming} upcoming &bull;{' '}
              {counts.open} open now &bull; {selectedBatch.student_count || 0} students &bull; times in Asia/Kolkata
            </p>
          </div>
          <button type="button" className="portal-btn-primary" onClick={() => setShowSchedule(true)}>
            <CalendarClock size={15} />
            Schedule exam
          </button>
        </div>

        <div className="portal-tabs">
          {[
            { id: 'all', label: 'All', count: counts.all },
            { id: 'upcoming', label: 'Upcoming', count: counts.upcoming },
            { id: 'open', label: 'Open now', count: counts.open },
            { id: 'ended', label: 'Ended', count: counts.ended },
            { id: 'cancelled', label: 'Cancelled', count: counts.cancelled },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              className={`portal-tab ${statusTab === t.id ? 'active' : ''}`}
              onClick={() => setStatusTab(t.id)}
            >
              <span>{t.label}</span>
              <span className="portal-tab-count">{t.count}</span>
            </button>
          ))}
        </div>

        <SearchToolbar
          value={sessionSearch}
          onChange={setSessionSearch}
          placeholder="Search exam papers"
        />

        {error && <div className="auth-alert error">{error}</div>}

        <div className="portal-card">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Exam</th>
                <th>Starts</th>
                <th>Ends</th>
                <th>Length</th>
                <th>Participants</th>
                <th>Status</th>
                <th style={{ width: 52 }}></th>
              </tr>
            </thead>
            <tbody>
              {loadingSessions ? (
                <tr><td colSpan={7}>Loading exam sessions...</td></tr>
              ) : sessions.length === 0 ? (
                <tr><td colSpan={7}>No exam sessions found for this batch.</td></tr>
              ) : (
                sessions.map((s) => {
                  const badge = getStatusBadge(s.status);
                  return (
                    <tr key={s.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <span className="portal-paper-icon">
                            <ClipboardList size={16} />
                          </span>
                          <div>
                            <div style={{ fontWeight: 600, color: '#111827' }}>{s.title}</div>
                            <div style={{ fontSize: '0.78rem', color: '#6b7280' }}>Whole batch</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ color: '#4b5563', fontSize: '0.82rem', whiteSpace: 'nowrap' }}>
                        {formatDateTime(s.start_time)}
                      </td>
                      <td style={{ color: '#4b5563', fontSize: '0.82rem', whiteSpace: 'nowrap' }}>
                        {formatDateTime(s.end_time)}
                      </td>
                      <td style={{ color: '#4b5563', fontSize: '0.85rem' }}>
                        {s.duration_minutes} min
                      </td>
                      <td style={{ color: '#4b5563', fontSize: '0.85rem' }}>
                        {s.participant_count} {s.participant_count === 1 ? 'student' : 'students'}
                      </td>
                      <td>
                        <span className={`portal-badge ${badge.tone}`}>
                          <span className="portal-status-dot" />
                          {badge.label}
                        </span>
                      </td>
                      <td>
                        <div className="portal-menu-wrap">
                          <button
                            type="button"
                            className="portal-icon-btn"
                            aria-label="Session actions"
                            onClick={() => setOpenMenuId(openMenuId === s.id ? null : s.id)}
                          >
                            <MoreVertical size={16} />
                          </button>
                          {openMenuId === s.id && (
                            <div className="portal-menu-dropdown" style={{ minWidth: 180 }}>
                              <button
                                type="button"
                                className="portal-menu-item"
                                onClick={() => openParticipantsView(s)}
                              >
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                  <Users size={14} /> View attendees &amp; results
                                </span>
                              </button>
                              {s.status !== 'cancelled' && s.status !== 'ended' && (
                                <button
                                  type="button"
                                  className="portal-menu-item danger"
                                  onClick={() => handleCancel(s.id)}
                                >
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                    <XCircle size={14} /> Cancel exam
                                  </span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {showSchedule && (
          <ScheduleExamModal
            batch={selectedBatch}
            onClose={() => setShowSchedule(false)}
            onScheduled={() => loadBatchSessions(selectedBatch.id)}
          />
        )}
      </div>
    );
  }

  // Page 1: Batches list
  return (
    <div className="portal-panel">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Exam sessions</h1>
          <p className="portal-page-sub">
            Choose a batch to see and schedule its exams &bull; {batches.length}{' '}
            {batches.length === 1 ? 'batch' : 'batches'} &bull; all times Asia/Kolkata
          </p>
        </div>
      </div>

      <SearchToolbar
        value={batchSearch}
        onChange={setBatchSearch}
        placeholder="Search batches"
      />

      {error && <div className="auth-alert error">{error}</div>}

      <div className="portal-card">
        <table className="portal-table">
          <thead>
            <tr>
              <th>Batch</th>
              <th>Students</th>
              <th>Exams</th>
              <th>Next exam</th>
              <th style={{ width: 100 }}></th>
            </tr>
          </thead>
          <tbody>
            {loadingBatches ? (
              <tr><td colSpan={5}>Loading batches...</td></tr>
            ) : batches.length === 0 ? (
              <tr><td colSpan={5}>No batches found.</td></tr>
            ) : (
              batches.map((b) => (
                <tr key={b.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span className="portal-paper-icon">
                        <Layers size={16} />
                      </span>
                      <div>
                        <div style={{ fontWeight: 600, color: '#111827' }}>{b.name}</div>
                        <div style={{ fontSize: '0.78rem', color: '#6b7280' }}>{b.level}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ color: '#4b5563' }}>
                    {b.student_count} {b.student_count === 1 ? 'student' : 'students'}
                  </td>
                  <td style={{ color: '#4b5563' }}>
                    {b.exam_count > 0
                      ? `${b.exam_count} ${b.exam_count === 1 ? 'exam' : 'exams'}`
                      : 'None yet'}
                  </td>
                  <td style={{ color: '#6b7280', fontSize: '0.85rem' }}>
                    {formatDateTime(b.next_exam_at)}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      type="button"
                      className="portal-btn-logout"
                      onClick={() => setSelectedBatch(b)}
                    >
                      Open
                      <ChevronRight size={15} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
