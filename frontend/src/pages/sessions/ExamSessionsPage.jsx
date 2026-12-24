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
import AttemptResultPage, { formatElapsedDuration } from '../reports/AttemptResultPage.jsx';
import {
  cancelExamSession,
  fetchBatchSessions,
  fetchParticipantResult,
  fetchSessionBatches,
  fetchSessionParticipants,
} from '../../services/api/sessions.api.js';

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
    const batchLevels =
      Array.isArray(selectedBatch.enabled_levels) && selectedBatch.enabled_levels.length > 0
        ? selectedBatch.enabled_levels
        : [selectedBatch.level];

    return (
      <div className="portal-panel">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 10 }}>
          <button
            type="button"
            onClick={() => {
              setSelectedBatch(null);
              setStatusTab('all');
              setSessionSearch('');
            }}
            style={{ background: 'none', border: 'none', padding: 0, color: 'var(--accent-blue)', fontWeight: 600, cursor: 'pointer' }}
          >
            Exam sessions
          </button>
          <ChevronRight size={14} />
          <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{selectedBatch.name}</span>
        </div>

        <div className="portal-page-header" style={{ marginBottom: 18 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h1 className="portal-page-title" style={{ margin: 0 }}>{selectedBatch.name}</h1>
              {batchLevels.map((lvl) => (
                <span key={lvl} className="portal-badge indigo">{lvl}</span>
              ))}
            </div>
            <p className="portal-page-sub">
              {selectedBatch.branch_name || 'Nadiad'}
              {selectedBatch.timing ? ` · ${selectedBatch.timing}` : ''} · {selectedBatch.student_count || 0} students · times in Asia/Kolkata
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="portal-btn-outline"
              onClick={() => {
                setSelectedBatch(null);
                setStatusTab('all');
                setSessionSearch('');
              }}
            >
              <ChevronLeft size={14} />
              All Batches
            </button>
            <button type="button" className="portal-btn-primary" onClick={() => setShowSchedule(true)}>
              <CalendarClock size={15} />
              Schedule exam
            </button>
          </div>
        </div>

        <div className="portal-kpi-grid portal-kpi-grid-4" style={{ marginBottom: 18 }}>
          <div className="portal-kpi-card">
            <div className="portal-kpi-icon blue"><ClipboardList size={18} /></div>
            <div>
              <div className="portal-kpi-label">Total Exams</div>
              <div className="portal-kpi-value">{counts.all}</div>
            </div>
          </div>
          <div className="portal-kpi-card">
            <div className="portal-kpi-icon green"><CheckCircle2 size={18} /></div>
            <div>
              <div className="portal-kpi-label">Open Now</div>
              <div className="portal-kpi-value">{counts.open}</div>
            </div>
          </div>
          <div className="portal-kpi-card">
            <div className="portal-kpi-icon indigo"><CalendarClock size={18} /></div>
            <div>
              <div className="portal-kpi-label">Upcoming</div>
              <div className="portal-kpi-value">{counts.upcoming}</div>
            </div>
          </div>
          <div className="portal-kpi-card">
            <div className="portal-kpi-icon amber"><Layers size={18} /></div>
            <div>
              <div className="portal-kpi-label">Ended / Cancelled</div>
              <div className="portal-kpi-value">{(counts.ended || 0) + (counts.cancelled || 0)}</div>
            </div>
          </div>
        </div>

        <div className="portal-toolbar" style={{ marginBottom: 14 }}>
          <div className="portal-header-search" style={{ flex: '1 1 260px', maxWidth: 360 }}>
            <Search size={14} className="portal-header-search-icon" />
            <input
              type="text"
              className="portal-header-search-input"
              style={{ width: '100%', paddingRight: 28 }}
              placeholder="Search exam papers..."
              value={sessionSearch}
              onChange={(e) => setSessionSearch(e.target.value)}
            />
            {sessionSearch && (
              <button
                type="button"
                className="portal-search-clear"
                onClick={() => setSessionSearch('')}
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            )}
          </div>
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

        {error && <div className="portal-alert-error" style={{ marginBottom: 14 }}>{error}</div>}

        <div className="portal-table-wrap">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Exam</th>
                <th>Starts</th>
                <th>Ends</th>
                <th>Length</th>
                <th>Participants</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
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
                            <button
                              type="button"
                              onClick={() => openParticipantsView(s)}
                              style={{
                                background: 'none',
                                border: 'none',
                                padding: 0,
                                fontWeight: 600,
                                color: 'var(--accent-blue)',
                                cursor: 'pointer',
                                textAlign: 'left',
                              }}
                            >
                              {s.title}
                            </button>
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Whole batch</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', whiteSpace: 'nowrap' }}>
                        {formatDateTime(s.start_time)}
                      </td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', whiteSpace: 'nowrap' }}>
                        {formatDateTime(s.end_time)}
                      </td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                        {s.duration_minutes} min
                      </td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                        {s.participant_count} {s.participant_count === 1 ? 'student' : 'students'}
                      </td>
                      <td>
                        <span className={`portal-badge ${badge.tone}`}>
                          <span className="portal-status-dot" />
                          {badge.label}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <button
                            type="button"
                            className="portal-btn-outline"
                            style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                            onClick={() => openParticipantsView(s)}
                          >
                            <Users size={13} />
                            Attendance &amp; Results
                          </button>
                          {s.status !== 'cancelled' && s.status !== 'ended' && (
                            <button
                              type="button"
                              className="portal-btn-outline"
                              style={{ padding: '5px 10px', fontSize: '0.78rem', color: '#dc2626' }}
                              onClick={() => handleCancel(s.id)}
                              title="Cancel exam"
                            >
                              <XCircle size={13} />
                              Cancel
                            </button>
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
  const hasFilters = Boolean(batchSearch || branchFilter || levelFilter || batchStatusFilter !== 'all');

  return (
    <div className="portal-panel">
      <div className="portal-page-header">
        <div className="portal-page-title-wrap">
          <div className="portal-page-icon">
            <CalendarClock size={20} />
          </div>
          <div>
            <h1 className="portal-page-title">Exam Sessions</h1>
            <p className="portal-page-sub">
              Select a batch to schedule, monitor, or review exams · all times Asia/Kolkata
            </p>
          </div>
        </div>
        <button
          type="button"
          className="portal-btn-primary"
          onClick={() => {
            setScheduleBatchTarget(null);
            setShowTopSchedule(true);
          }}
        >
          <CalendarPlus size={15} />
          Schedule Exam
        </button>
      </div>

      {/* 4 Summary KPI Cards */}
      <div className="portal-kpi-grid portal-kpi-grid-4" style={{ marginBottom: 18 }}>
        <div className="portal-kpi-card tint-info">
          <div className="portal-kpi-row">
            <div className="portal-kpi-icon">
              <Layers size={20} />
            </div>
            <div>
              <div className="portal-kpi-label">Total Batches</div>
              <div className="portal-kpi-value">{batchSummary.totalBatches}</div>
            </div>
          </div>
        </div>
        <div className="portal-kpi-card tint-purple">
          <div className="portal-kpi-row">
            <div className="portal-kpi-icon">
              <FileText size={20} />
            </div>
            <div>
              <div className="portal-kpi-label">Total Exams</div>
              <div className="portal-kpi-value">{batchSummary.totalExams}</div>
            </div>
          </div>
        </div>
        <div className="portal-kpi-card tint-pending">
          <div className="portal-kpi-row">
            <div className="portal-kpi-icon">
              <CalendarClock size={20} />
            </div>
            <div>
              <div className="portal-kpi-label">Open / Upcoming</div>
              <div className="portal-kpi-value">{batchSummary.activeExams}</div>
            </div>
          </div>
        </div>
        <div className="portal-kpi-card tint-approved">
          <div className="portal-kpi-row">
            <div className="portal-kpi-icon">
              <Users size={20} />
            </div>
            <div>
              <div className="portal-kpi-label">Unique Students</div>
              <div className="portal-kpi-value">{batchSummary.uniqueStudents}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filters Toolbar */}
      <div className="portal-toolbar" style={{ marginBottom: 16 }}>
        <div className="portal-header-search" style={{ flex: '1 1 240px', maxWidth: 320 }}>
          <Search size={14} className="portal-header-search-icon" />
          <input
            type="text"
            className="portal-header-search-input"
            style={{ width: '100%', paddingRight: 28 }}
            placeholder="Search batches by name or level..."
            value={batchSearch}
            onChange={(e) => setBatchSearch(e.target.value)}
          />
          {batchSearch && (
            <button
              type="button"
              className="portal-search-clear"
              onClick={() => setBatchSearch('')}
              aria-label="Clear search"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <select
          className="portal-select"
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
        >
          <option value="">All Branches</option>
          {availableBranches.map((br) => (
            <option key={br} value={br}>
              {br}
            </option>
          ))}
        </select>

        <select
          className="portal-select"
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value)}
        >
          <option value="">All Course Levels</option>
          {availableLevels.map((lvl) => (
            <option key={lvl} value={lvl}>
              {lvl}
            </option>
          ))}
        </select>

        <select
          className="portal-select"
          value={batchStatusFilter}
          onChange={(e) => setBatchStatusFilter(e.target.value)}
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="archived">Archived</option>
        </select>

        {hasFilters && (
          <button
            type="button"
            className="portal-btn-outline"
            onClick={() => {
              setBatchSearch('');
              setBranchFilter('');
              setLevelFilter('');
              setBatchStatusFilter('all');
            }}
          >
            Clear
          </button>
        )}

        <div className="portal-view-toggle" role="group" aria-label="View mode">
          <button
            type="button"
            className={`portal-view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
            onClick={() => setViewMode('list')}
          >
            <List size={14} />
            List
          </button>
          <button
            type="button"
            className={`portal-view-toggle-btn ${viewMode === 'cards' ? 'active' : ''}`}
            onClick={() => setViewMode('cards')}
          >
            <LayoutGrid size={14} />
            Cards
          </button>
        </div>
      </div>

      {error && <div className="portal-alert-error" style={{ marginBottom: 14 }}>{error}</div>}

      {viewMode === 'list' ? (
        <div className="portal-table-wrap">
          <table className="portal-table">
            <thead>
              <tr>
                <th style={{ width: 42 }}>#</th>
                <th>
                  <button type="button" className="portal-sort-btn" onClick={() => toggleBatchSort('name')}>
                    Batch Name <ArrowUpDown size={12} />
                  </button>
                </th>
                <th>
                  <button type="button" className="portal-sort-btn" onClick={() => toggleBatchSort('branch')}>
                    Branch <ArrowUpDown size={12} />
                  </button>
                </th>
                <th>
                  <button type="button" className="portal-sort-btn" onClick={() => toggleBatchSort('level')}>
                    Course Level <ArrowUpDown size={12} />
                  </button>
                </th>
                <th>
                  <button type="button" className="portal-sort-btn" onClick={() => toggleBatchSort('students')}>
                    Students <ArrowUpDown size={12} />
                  </button>
                </th>
                <th>
                  <button type="button" className="portal-sort-btn" onClick={() => toggleBatchSort('exams')}>
                    Exams <ArrowUpDown size={12} />
                  </button>
                </th>
                <th>
                  <button type="button" className="portal-sort-btn" onClick={() => toggleBatchSort('next_exam')}>
                    Next Exam <ArrowUpDown size={12} />
                  </button>
                </th>
                <th>
                  <button type="button" className="portal-sort-btn" onClick={() => toggleBatchSort('status')}>
                    Status <ArrowUpDown size={12} />
                  </button>
                </th>
                <th style={{ width: 115 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loadingBatches ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>
                    Loading batches...
                  </td>
                </tr>
              ) : filteredBatches.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
                    No batches found matching your filters.
                  </td>
                </tr>
              ) : (
                filteredBatches.map((b, idx) => {
                  const levels =
                    Array.isArray(b.enabled_levels) && b.enabled_levels.length > 0
                      ? b.enabled_levels
                      : b.level
                        ? [b.level]
                        : [];
                  const activeCount = (b.open_exam_count || 0) + (b.upcoming_exam_count || 0);
                  const isArchived = b.status === 'archived' || b.is_active === false;

                  return (
                    <tr key={b.id}>
                      <td style={{ color: 'var(--text-muted)', fontWeight: 600 }}>{idx + 1}</td>
                      <td>
                        <button
                          type="button"
                          onClick={() => setSelectedBatch(b)}
                          style={{
                            background: 'none',
                            border: 'none',
                            padding: 0,
                            color: 'var(--accent-blue)',
                            fontWeight: 700,
                            fontSize: '0.92rem',
                            cursor: 'pointer',
                            textAlign: 'left',
                          }}
                        >
                          {b.name}
                        </button>
                        {b.timing && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 3 }}>
                            <Calendar size={12} />
                            <span>{b.timing}</span>
                          </div>
                        )}
                      </td>
                      <td>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.84rem' }}>
                          <Building2 size={14} color="var(--text-muted)" />
                          {b.branch_name || 'Nadiad'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                          {levels.map((lvl) => (
                            <span key={lvl} className="portal-badge indigo">
                              {lvl}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                          <Users size={14} color="var(--text-muted)" />
                          {b.student_count ?? 0}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600 }}>
                            <FileText size={14} color="var(--text-muted)" />
                            {b.exam_count ?? 0}
                          </span>
                          {activeCount > 0 && (
                            <span className="portal-badge green" style={{ fontSize: '0.72rem' }}>
                              {activeCount} active
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ color: 'var(--text-muted)', fontSize: '0.83rem' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <Calendar size={13} />
                          {b.next_exam_at ? formatDateTime(b.next_exam_at) : 'Nothing scheduled'}
                        </span>
                      </td>
                      <td>
                        <span className={`portal-badge ${isArchived ? 'gray' : 'green'}`}>
                          <span className="portal-status-dot" />
                          {isArchived ? 'Archived' : 'Active'}
                        </span>
                      </td>
                      <td>
                        <div className="portal-row-actions">
                          <button
                            type="button"
                            className="portal-action-icon-btn"
                            title="View Batch Sessions"
                            aria-label={`View sessions for ${b.name}`}
                            onClick={() => setSelectedBatch(b)}
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            type="button"
                            className="portal-action-icon-btn"
                            title="Schedule Exam"
                            aria-label={`Schedule exam for ${b.name}`}
                            onClick={() => {
                              setScheduleBatchTarget(b);
                              setShowTopSchedule(true);
                            }}
                          >
                            <Pencil size={14} />
                          </button>
                          <div className="portal-menu-wrap">
                            <button
                              type="button"
                              className="portal-action-icon-btn"
                              title="More actions"
                              aria-label={`More actions for ${b.name}`}
                              onClick={() => setOpenBatchMenuId(openBatchMenuId === b.id ? null : b.id)}
                            >
                              <MoreVertical size={15} />
                            </button>
                            {openBatchMenuId === b.id && (
                              <div className="portal-menu-dropdown">
                                <button
                                  type="button"
                                  className="portal-menu-item"
                                  onClick={() => {
                                    setOpenBatchMenuId(null);
                                    setSelectedBatch(b);
                                  }}
                                >
                                  <Eye size={14} />
                                  Open Sessions
                                </button>
                                <button
                                  type="button"
                                  className="portal-menu-item"
                                  onClick={() => {
                                    setOpenBatchMenuId(null);
                                    setScheduleBatchTarget(b);
                                    setShowTopSchedule(true);
                                  }}
                                >
                                  <CalendarPlus size={14} />
                                  Schedule Exam
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="portal-cards-grid-3">
          {loadingBatches ? (
            <div style={{ padding: 24, color: 'var(--text-muted)' }}>Loading batches...</div>
          ) : filteredBatches.length === 0 ? (
            <div style={{ padding: 24, color: 'var(--text-muted)' }}>No batches found matching your filters.</div>
          ) : (
            filteredBatches.map((b) => {
              const levels =
                Array.isArray(b.enabled_levels) && b.enabled_levels.length > 0
                  ? b.enabled_levels
                  : b.level
                    ? [b.level]
                    : [];
              const isArchived = b.status === 'archived' || b.is_active === false;

              return (
                <div key={b.id} className="portal-batch-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                    <div>
                      <button
                        type="button"
                        onClick={() => setSelectedBatch(b)}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          color: 'var(--accent-blue)',
                          fontWeight: 700,
                          fontSize: '0.98rem',
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        {b.name}
                      </button>
                      {b.timing && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 4 }}>
                          <Calendar size={12} />
                          <span>{b.timing}</span>
                        </div>
                      )}
                    </div>
                    <span className={`portal-badge ${isArchived ? 'gray' : 'green'}`}>
                      <span className="portal-status-dot" />
                      {isArchived ? 'Archived' : 'Active'}
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                    {levels.map((lvl) => (
                      <span key={lvl} className="portal-badge indigo">{lvl}</span>
                    ))}
                  </div>

                  <div className="portal-batch-card-meta">
                    <span><Building2 size={13} /> {b.branch_name || 'Nadiad'}</span>
                    <span><Users size={13} /> {b.student_count ?? 0} students</span>
                    <span><FileText size={13} /> {b.exam_count ?? 0} exams</span>
                  </div>

                  <div className="portal-batch-card-footer">
                    <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Calendar size={12} />
                      {b.next_exam_at ? formatDateTime(b.next_exam_at) : 'Nothing scheduled'}
                    </span>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="portal-btn-outline"
                        style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                        onClick={() => {
                          setScheduleBatchTarget(b);
                          setShowTopSchedule(true);
                        }}
                      >
                        Schedule
                      </button>
                      <button
                        type="button"
                        className="portal-btn-primary"
                        style={{ padding: '5px 11px', fontSize: '0.78rem' }}
                        onClick={() => setSelectedBatch(b)}
                      >
                        Open
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {showTopSchedule && (
        <ScheduleExamModal
          batch={scheduleBatchTarget}
          batches={batches}
          onClose={() => {
            setShowTopSchedule(false);
            setScheduleBatchTarget(null);
          }}
          onScheduled={() => loadBatches()}
        />
      )}
    </div>
  );
}
