import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Building2,
  Calendar,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Eye,
  FileText,
  Layers,
  LayoutGrid,
  List,
  MoreVertical,
  Pencil,
  Search,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useDebounce } from '../../hooks/useDebounce.js';
import { useOutsideMenuClose } from '../../hooks/useOutsideMenuClose.js';
import SearchToolbar from '../../components/common/SearchToolbar.jsx';
import ScheduleExamModal from '../../features/sessions/ScheduleExamModal.jsx';
import SessionBatches from './components/SessionBatches.jsx';
import BatchSessions from './components/BatchSessions.jsx';
import AttemptResultPage, { formatElapsedDuration } from '../reports/AttemptResultPage.jsx';
import {
  cancelExamSession,
  fetchBatchSessions,
  fetchParticipantResult,
  fetchSessionBatches,
  fetchSessionParticipants,
} from '../../shared/api/sessions.api.js';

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

function getAttendanceBadge(status, attemptStatus) {
  if (status === 'attended') {
    return {
      label: attemptStatus === 'in_progress' ? 'Attended (In progress)' : 'Attended',
      tone: 'green',
    };
  }
  if (status === 'in_progress') return { label: 'Attended (In progress)', tone: 'green' };
  return { label: 'Not attended', tone: 'gray' };
}

export default function ExamSessionsView() {
  const [batches, setBatches] = useState([]);
  const [batchSummary, setBatchSummary] = useState({
    totalBatches: 0,
    totalExams: 0,
    activeExams: 0,
    uniqueStudents: 0,
  });
  const [batchSearch, setBatchSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [batchStatusFilter, setBatchStatusFilter] = useState('all');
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
  const [participantSearch, setParticipantSearch] = useState('');
  const [attendanceFilter, setAttendanceFilter] = useState('all');
  const [loadingParticipants, setLoadingParticipants] = useState(false);

  const [selectedResult, setSelectedResult] = useState(null);
  const [loadingResult, setLoadingResult] = useState(false);

  const [showSchedule, setShowSchedule] = useState(false);
  const [showTopSchedule, setShowTopSchedule] = useState(false);
  const [scheduleBatchTarget, setScheduleBatchTarget] = useState(null);
  const [viewMode, setViewMode] = useState('list');
  const [batchSort, setBatchSort] = useState({ key: 'name', dir: 'asc' });
  const [openMenuId, setOpenMenuId] = useState(null);
  const [openBatchMenuId, setOpenBatchMenuId] = useState(null);
  useOutsideMenuClose(Boolean(openMenuId || openBatchMenuId), () => {
    setOpenMenuId(null);
    setOpenBatchMenuId(null);
  });
  const [error, setError] = useState('');

  const loadBatches = async (search = debouncedBatchSearch) => {
    setLoadingBatches(true);
    setError('');
    try {
      const data = await fetchSessionBatches(search);
      const list = data.batches || [];
      setBatches(list);
      setBatchSummary(
        data.summary || {
          totalBatches: list.length,
          totalExams: list.reduce((acc, b) => acc + (b.exam_count || 0), 0),
          activeExams: list.reduce((acc, b) => acc + (b.open_exam_count || 0) + (b.upcoming_exam_count || 0), 0),
          uniqueStudents: list.reduce((acc, b) => acc + (b.student_count || 0), 0),
        }
      );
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

  const availableBranches = useMemo(() => {
    const names = [...new Set(batches.map((b) => b.branch_name || 'Nadiad'))];
    return names.sort();
  }, [batches]);

  const availableLevels = useMemo(() => {
    const lvls = new Set();
    batches.forEach((b) => {
      const arr = Array.isArray(b.enabled_levels) && b.enabled_levels.length > 0 ? b.enabled_levels : [b.level];
      arr.filter(Boolean).forEach((l) => lvls.add(l));
    });
    return [...lvls].sort();
  }, [batches]);

  const toggleBatchSort = (key) => {
    setBatchSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: 'asc' }
    );
  };

  const filteredBatches = useMemo(() => {
    const filtered = batches.filter((b) => {
      const bBranch = b.branch_name || 'Nadiad';
      const bLevels = Array.isArray(b.enabled_levels) && b.enabled_levels.length > 0 ? b.enabled_levels : [b.level];
      const bStatus = b.status || (b.is_active === false ? 'archived' : 'active');
      if (branchFilter && bBranch !== branchFilter) return false;
      if (levelFilter && !bLevels.includes(levelFilter)) return false;
      if (batchStatusFilter !== 'all' && bStatus !== batchStatusFilter) return false;
      return true;
    });

    const dir = batchSort.dir === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      if (batchSort.key === 'branch') {
        return (a.branch_name || 'Nadiad').localeCompare(b.branch_name || 'Nadiad') * dir;
      }
      if (batchSort.key === 'level') {
        return (a.level || '').localeCompare(b.level || '') * dir;
      }
      if (batchSort.key === 'students') {
        return ((a.student_count ?? 0) - (b.student_count ?? 0)) * dir;
      }
      if (batchSort.key === 'exams') {
        return ((a.exam_count ?? 0) - (b.exam_count ?? 0)) * dir;
      }
      if (batchSort.key === 'next_exam') {
        const ta = a.next_exam_at ? new Date(a.next_exam_at).getTime() : 0;
        const tb = b.next_exam_at ? new Date(b.next_exam_at).getTime() : 0;
        return (ta - tb) * dir;
      }
      if (batchSort.key === 'status') {
        const sa = a.status || (a.is_active === false ? 'archived' : 'active');
        const sb = b.status || (b.is_active === false ? 'archived' : 'active');
        return sa.localeCompare(sb) * dir;
      }
      return (a.name || '').localeCompare(b.name || '') * dir;
    });
  }, [batches, branchFilter, levelFilter, batchStatusFilter, batchSort]);

  // Page 4: Particular student's exam result
  if (selectedResult || loadingResult) {
    const r = selectedResult?.result;
    if (loadingResult) {
      return (
        <div className="portal-panel">
          <button
            type="button"
            className="portal-btn-outline"
            style={{ marginBottom: 14 }}
            onClick={() => setSelectedResult(null)}
          >
            <ChevronLeft size={15} />
            Back to attendees
          </button>
          <div style={{ padding: 24, color: 'var(--text-muted)' }}>Loading student result...</div>
        </div>
      );
    }
    if (!r) {
      return (
        <div className="portal-panel">
          <button
            type="button"
            className="portal-btn-outline"
            style={{ marginBottom: 14 }}
            onClick={() => setSelectedResult(null)}
          >
            <ChevronLeft size={15} />
            Back to attendees
          </button>
          <div className="portal-alert-error">
            No submitted exam result was found for this student in this session.
          </div>
        </div>
      );
    }
    return (
      <AttemptResultPage
        attempt={r}
        backLabel="Back to attendees"
        onBack={() => setSelectedResult(null)}
      />
    );
  }

  // Page 3: Session attendees list
  if (selectedSession) {
    const sBadge = getStatusBadge(selectedSession.status);
    const attendedList = participants.filter((p) => p.attendance_status === 'attended');
    const attendedCount = attendedList.length;
    const notAttendedCount = Math.max(0, participants.length - attendedCount);
    const scoredList = attendedList.filter((p) => Number(p.objective_max || 0) > 0);
    const avgPct =
      scoredList.length > 0
        ? Math.round(
            scoredList.reduce(
              (acc, p) => acc + (Number(p.objective_score || 0) / Number(p.objective_max || 1)) * 100,
              0
            ) / scoredList.length
          )
        : 0;

    const pq = participantSearch.trim().toLowerCase();
    const filteredParticipants = participants.filter((p) => {
      if (attendanceFilter !== 'all' && p.attendance_status !== attendanceFilter) return false;
      if (!pq) return true;
      return (
        (p.student_name || '').toLowerCase().includes(pq) ||
        (p.student_email || '').toLowerCase().includes(pq)
      );
    });
    return (
      <div className="portal-panel">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => {
              setSelectedSession(null);
              setParticipants([]);
              setSelectedBatch(null);
            }}
            style={{ background: 'none', border: 'none', padding: 0, color: 'var(--accent-blue)', fontWeight: 600, cursor: 'pointer' }}
          >
            Exam sessions
          </button>
          <ChevronRight size={14} />
          <button
            type="button"
            onClick={() => {
              setSelectedSession(null);
              setParticipants([]);
            }}
            style={{ background: 'none', border: 'none', padding: 0, color: 'var(--accent-blue)', fontWeight: 600, cursor: 'pointer' }}
          >
            {selectedBatch?.name || 'Batch'}
          </button>
          <ChevronRight size={14} />
          <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{selectedSession.title}</span>
        </div>

        <div className="portal-page-header" style={{ marginBottom: 18 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h1 className="portal-page-title" style={{ margin: 0 }}>{selectedSession.title}</h1>
              <span className={`portal-badge ${sBadge.tone}`}>
                <span className="portal-status-dot" />
                {sBadge.label}
              </span>
            </div>
            <p className="portal-page-sub">
              Start: {formatDateTime(selectedSession.start_time)} &bull; End: {formatDateTime(selectedSession.end_time)}
            </p>
          </div>
          <button
            type="button"
            className="portal-btn-outline"
            onClick={() => {
              setSelectedSession(null);
              setParticipants([]);
            }}
          >
            <ChevronLeft size={14} />
            Back to {selectedBatch?.name || 'sessions'}
          </button>
        </div>

        <div className="portal-kpi-grid portal-kpi-grid-4" style={{ marginBottom: 18 }}>
          <div className="portal-kpi-card">
            <div className="portal-kpi-icon blue"><Users size={18} /></div>
            <div>
              <div className="portal-kpi-label">Total Students</div>
              <div className="portal-kpi-value">{participants.length}</div>
            </div>
          </div>
          <div className="portal-kpi-card">
            <div className="portal-kpi-icon green"><CheckCircle2 size={18} /></div>
            <div>
              <div className="portal-kpi-label">Attended</div>
              <div className="portal-kpi-value">{attendedCount}</div>
            </div>
          </div>
          <div className="portal-kpi-card">
            <div className="portal-kpi-icon amber"><XCircle size={18} /></div>
            <div>
              <div className="portal-kpi-label">Not Attended</div>
              <div className="portal-kpi-value">{notAttendedCount}</div>
            </div>
          </div>
          <div className="portal-kpi-card">
            <div className="portal-kpi-icon indigo"><ClipboardList size={18} /></div>
            <div>
              <div className="portal-kpi-label">Average Score</div>
              <div className="portal-kpi-value">{avgPct}%</div>
            </div>
          </div>
        </div>

        {error && <div className="portal-alert-error" style={{ marginBottom: 14 }}>{error}</div>}

        <SearchToolbar
          value={participantSearch}
          onChange={setParticipantSearch}
          placeholder="Search student by name or email..."
        >
          <select
            className="portal-select"
            value={attendanceFilter}
            onChange={(e) => setAttendanceFilter(e.target.value)}
          >
            <option value="all">All students</option>
            <option value="attended">Attended</option>
            <option value="not_attended">Not attended</option>
          </select>
        </SearchToolbar>

        <div className="portal-table-wrap">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Attendance</th>
                <th>Started</th>
                <th>Submitted</th>
                <th>Time Taken</th>
                <th>Warnings</th>
                <th>Score</th>
                <th style={{ width: 130 }}></th>
              </tr>
            </thead>
            <tbody>
              {loadingParticipants ? (
                <tr><td colSpan={8}>Loading attendees...</td></tr>
              ) : filteredParticipants.length === 0 ? (
                <tr><td colSpan={8}>{participants.length === 0 ? 'No students in this batch.' : 'No students match your filters.'}</td></tr>
              ) : (
                filteredParticipants.map((p) => {
                  const att = getAttendanceBadge(p.attendance_status, p.attempt_status);
                  const canViewResult = p.attendance_status === 'attended' && Boolean(p.attempt_id);
                  const scoreText =
                    p.attempt_id !== null && p.attempt_id !== undefined
                      ? `${p.objective_score ?? 0} / ${p.objective_max ?? 0}`
                      : '-';
                  const timeTakenText = p.started_at
                    ? p.submitted_at
                      ? formatElapsedDuration(p.started_at, p.submitted_at)
                      : `In progress (${formatElapsedDuration(p.started_at, new Date().toISOString())})`
                    : '-';
                  const warnings = Number(p.warning_count || 0);
                  return (
                    <tr key={p.student_id}>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{p.student_name}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{p.student_email}</div>
                      </td>
                      <td>
                        <span className={`portal-badge ${att.tone}`}>
                          <span className="portal-status-dot" />
                          {att.label}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', whiteSpace: 'nowrap' }}>
                        {p.started_at ? formatDateTime(p.started_at) : '-'}
                      </td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', whiteSpace: 'nowrap' }}>
                        {p.submitted_at ? formatDateTime(p.submitted_at) : '-'}
                      </td>
                      <td style={{ color: 'var(--accent-blue)', fontWeight: 600, fontSize: '0.82rem', whiteSpace: 'nowrap' }}>
                        {timeTakenText}
                      </td>
                      <td>
                        {p.attempt_id ? (
                          <span className={`portal-badge ${warnings > 0 ? 'red' : 'gray'}`}>
                            <span className="portal-status-dot" />
                            {warnings} {warnings === 1 ? 'warning' : 'warnings'}
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: '0.85rem' }}>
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
      <>
        <BatchSessions
          batch={selectedBatch}
          sessions={sessions}
          counts={counts}
          statusTab={statusTab}
          onStatusTabChange={setStatusTab}
          search={sessionSearch}
          onSearchChange={setSessionSearch}
          loading={loadingSessions}
          error={error}
          formatDateTime={formatDateTime}
          onBack={() => {
            setSelectedBatch(null);
            setStatusTab('all');
            setSessionSearch('');
          }}
          onSchedule={() => setShowSchedule(true)}
          onOpenParticipants={openParticipantsView}
          onCancel={handleCancel}
        />
        {showSchedule && (
          <ScheduleExamModal
            batch={selectedBatch}
            onClose={() => setShowSchedule(false)}
            onScheduled={() => loadBatchSessions(selectedBatch.id)}
          />
        )}
      </>
    );
  }

  // Page 1: Batches list (IELTS-aligned)
  return (
    <SessionBatches
      batches={batches}
      search={batchSearch}
      onSearchChange={setBatchSearch}
      loading={loadingBatches}
      error={error}
      formatDateTime={formatDateTime}
      onOpenBatch={(b) => setSelectedBatch(b)}
    />
  );
}
