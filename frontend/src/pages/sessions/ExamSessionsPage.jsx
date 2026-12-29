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
import { useDebouncedSearch } from '../../hooks/useDebounce.js';
import { isAbortError } from '../../shared/api/errorHandler.js';
import { useOutsideMenuClose } from '../../hooks/useOutsideMenuClose.js';
import SearchToolbar from '../../components/common/SearchToolbar.jsx';
import Modal from '../../components/common/Modal.jsx';
import ScheduleExamModal from './components/ScheduleExamModal.jsx';
import SessionBatches from './components/SessionBatches.jsx';
import BatchSessions from './components/BatchSessions.jsx';
import SessionRoster from './components/SessionRoster.jsx';
import './components/session-roster.css';
import AttemptResultPage from '../results/components/ResultDetail.jsx';
import {
  cancelExamSession,
  deleteExamSession,
  fetchBatchSessions,
  fetchParticipantResult,
  fetchSessionBatches,
  fetchSessionParticipants,
} from './api/sessionsApi.js';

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
  const {
    query: batchSearch,
    setQuery: setBatchSearch,
    term: debouncedBatchSearch,
  } = useDebouncedSearch();
  const [branchFilter, setBranchFilter] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [batchStatusFilter, setBatchStatusFilter] = useState('all');
  const [loadingBatches, setLoadingBatches] = useState(true);

  const [selectedBatch, setSelectedBatch] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [counts, setCounts] = useState({ all: 0, upcoming: 0, open: 0, ended: 0, cancelled: 0 });
  const [statusTab, setStatusTab] = useState('all');
  const {
    query: sessionSearch,
    setQuery: setSessionSearch,
    term: debouncedSessionSearch,
  } = useDebouncedSearch();
  const [loadingSessions, setLoadingSessions] = useState(false);

  // Participants & Result sub-pages
  const [selectedSession, setSelectedSession] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [loadingParticipants, setLoadingParticipants] = useState(false);
  const [participantsModal, setParticipantsModal] = useState(null);

  const [selectedResult, setSelectedResult] = useState(null);
  const [loadingResult, setLoadingResult] = useState(false);

  const [showSchedule, setShowSchedule] = useState(false);
  const [editingSession, setEditingSession] = useState(null);
  const [deletingSession, setDeletingSession] = useState(null);
  const [deletingSaving, setDeletingSaving] = useState(false);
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

  const loadBatches = async (search = debouncedBatchSearch, signal) => {
    setLoadingBatches(true);
    setError('');
    try {
      const data = await fetchSessionBatches(search, { signal, skipCache: true });
      if (signal?.aborted) return;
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
      if (!isAbortError(err) && !signal?.aborted) {
        setError(err.response?.data?.error || err.message || 'Failed to load batches.');
      }
    } finally {
      if (!signal?.aborted) {
        setLoadingBatches(false);
      }
    }
  };

  const loadBatchSessions = async (
    batchId,
    status = statusTab,
    search = debouncedSessionSearch,
    signal
  ) => {
    setLoadingSessions(true);
    setError('');
    try {
      const data = await fetchBatchSessions(batchId, { status, search }, { signal, skipCache: true });
      if (signal?.aborted) return;
      setSessions(data.sessions || []);
      setCounts(data.counts || { all: 0, upcoming: 0, open: 0, ended: 0, cancelled: 0 });
      if (data.batch) setSelectedBatch(data.batch);
    } catch (err) {
      if (!isAbortError(err) && !signal?.aborted) {
        setError(err.response?.data?.error || err.message || 'Failed to load exam sessions.');
      }
    } finally {
      if (!signal?.aborted) {
        setLoadingSessions(false);
      }
    }
  };

  const openAttemptsView = async (session) => {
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

  const openParticipantsModal = async (session) => {
    setParticipantsModal({ session, rows: [], loading: true, error: '' });
    try {
      const data = await fetchSessionParticipants(session.id);
      setParticipantsModal({
        session: data.session || session,
        rows: data.participants || [],
        loading: false,
        error: '',
      });
    } catch (err) {
      setParticipantsModal({
        session,
        rows: [],
        loading: false,
        error: err.response?.data?.error || err.message || 'Failed to load participants.',
      });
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
    if (selectedBatch) return undefined;
    const controller = new AbortController();
    loadBatches(debouncedBatchSearch, controller.signal);
    return () => controller.abort();
  }, [debouncedBatchSearch, selectedBatch]);

  useEffect(() => {
    if (!selectedBatch || selectedSession) return undefined;
    const controller = new AbortController();
    loadBatchSessions(selectedBatch.id, statusTab, debouncedSessionSearch, controller.signal);
    return () => controller.abort();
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

  const handleConfirmDelete = async () => {
    if (!deletingSession) return;
    setDeletingSaving(true);
    setError('');
    try {
      await deleteExamSession(deletingSession.id);
      setDeletingSession(null);
      if (selectedBatch) loadBatchSessions(selectedBatch.id);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to delete exam session.');
    } finally {
      setDeletingSaving(false);
    }
  };

  const availableBranches = useMemo(() => {
    const names = [...new Set(batches.map((b) => b.branch_name).filter(Boolean))];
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
      const bBranch = b.branch_name || '';
      const bLevels = Array.isArray(b.enabled_levels) && b.enabled_levels.length > 0 ? b.enabled_levels : [b.level];
      const bStatus = b.status || (b.is_active === false ? 'archived' : 'active');
      if (branchFilter === 'unassigned' && bBranch) return false;
      if (branchFilter && branchFilter !== 'unassigned' && bBranch !== branchFilter) return false;
      if (levelFilter && !bLevels.includes(levelFilter)) return false;
      if (batchStatusFilter !== 'all' && bStatus !== batchStatusFilter) return false;
      return true;
    });

    const dir = batchSort.dir === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      if (batchSort.key === 'branch') {
        return (a.branch_name || 'Unassigned').localeCompare(b.branch_name || 'Unassigned') * dir;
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
            Back to session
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
            Back to session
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
        backLabel="Back to session"
        onBack={() => setSelectedResult(null)}
      />
    );
  }

  // Page 3: Session attempts & roster (IELTS SessionRoster)
  if (selectedSession) {
    return (
      <SessionRoster
        session={selectedSession}
        batch={selectedBatch}
        participants={participants}
        loading={loadingParticipants}
        error={error}
        formatDateTime={formatDateTime}
        onBack={() => {
          setSelectedSession(null);
          setParticipants([]);
        }}
        onViewResult={openStudentResult}
      />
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
          onOpenParticipants={openParticipantsModal}
          onOpenAttempts={openAttemptsView}
          onEdit={(s) => setEditingSession(s)}
          onCancel={handleCancel}
          onDelete={(s) => setDeletingSession(s)}
        />
        {(showSchedule || editingSession) && (
          <ScheduleExamModal
            batch={selectedBatch}
            initialSession={editingSession}
            onClose={() => {
              setShowSchedule(false);
              setEditingSession(null);
            }}
            onScheduled={() => loadBatchSessions(selectedBatch.id)}
          />
        )}
        <Modal
          open={Boolean(deletingSession)}
          onClose={() => !deletingSaving && setDeletingSession(null)}
          title="Delete exam permanently?"
          maxWidth={460}
        >
          <p style={{ margin: '0 0 10px', fontSize: '0.9rem', color: 'var(--color-text-secondary)' }}>
            Are you sure you want to permanently delete{' '}
            <strong style={{ color: 'var(--color-text)' }}>{deletingSession?.title}</strong>?
          </p>
          <p style={{ margin: '0 0 18px', fontSize: '0.86rem', color: 'var(--brand-red, #b91c1c)' }}>
            This entire test and all associated student attempt data will be deleted permanently and cannot be recovered.
          </p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button
              type="button"
              className="portal-btn-outline"
              disabled={deletingSaving}
              onClick={() => setDeletingSession(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="portal-btn-primary"
              style={{ background: 'var(--brand-red, #b91c1c)' }}
              disabled={deletingSaving}
              onClick={handleConfirmDelete}
            >
              {deletingSaving ? 'Deleting...' : 'Delete permanently'}
            </button>
          </div>
        </Modal>
        {participantsModal && (
          <div
            className="sr-participants-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sr-participants-title"
            onClick={() => setParticipantsModal(null)}
          >
            <div className="sr-participants-modal" onClick={(e) => e.stopPropagation()}>
              <div className="sr-participants-head">
                <h3 id="sr-participants-title">
                  Participants · {participantsModal.session?.title}
                </h3>
                <button
                  type="button"
                  className="sr-participants-close"
                  onClick={() => setParticipantsModal(null)}
                >
                  Close
                </button>
              </div>
              {participantsModal.error && (
                <p className="ud-error" role="alert" style={{ marginBottom: 12 }}>
                  {participantsModal.error}
                </p>
              )}
              {participantsModal.loading ? (
                <p style={{ margin: 0, color: 'var(--color-text-secondary)', fontSize: 14 }}>
                  Loading participants…
                </p>
              ) : participantsModal.rows.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--color-text-secondary)', fontSize: 14 }}>
                  No eligible students in this batch.
                </p>
              ) : (
                <div className="sr-participants-list">
                  {participantsModal.rows.map((p) => {
                    const warnings = Number(p.warning_count || 0);
                    const statusLabel = !p.attempt_id
                      ? 'Not started'
                      : p.attempt_status === 'in_progress'
                        ? 'In progress'
                        : p.attempt_status === 'graded'
                          ? 'Graded'
                          : p.attempt_status === 'pending_review'
                            ? 'Pending review'
                            : 'Submitted';
                    return (
                      <p
                        key={p.student_id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                          flexWrap: 'wrap',
                        }}
                      >
                        <span>
                          <strong>{p.student_name}</strong> · {statusLabel}
                        </span>
                        {p.attempt_id && (
                          <span
                            className={`perf-status ${warnings > 0 ? 'is-cancelled' : 'is-ended'}`}
                          >
                            {warnings} {warnings === 1 ? 'warning' : 'warnings'}
                          </span>
                        )}
                      </p>
                    );
                  })}
                </div>
              )}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  flexWrap: 'wrap',
                  marginTop: 12,
                }}
              >
                <p className="sr-participants-foot" style={{ margin: 0 }}>
                  Whole-batch participants are captured when the session is created.
                </p>
                <button
                  type="button"
                  className="portal-btn-outline"
                  onClick={() => {
                    const targetSession = participantsModal.session;
                    setParticipantsModal(null);
                    if (targetSession) openAttemptsView(targetSession);
                  }}
                >
                  View attempts
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  // Page 1: Batches list (IELTS-aligned)
  return (
    <SessionBatches
      batches={batches}
      search={batchSearch}
      committedSearch={debouncedBatchSearch}
      onSearchChange={setBatchSearch}
      loading={loadingBatches}
      error={error}
      formatDateTime={formatDateTime}
      onOpenBatch={(b) => setSelectedBatch(b)}
    />
  );
}
