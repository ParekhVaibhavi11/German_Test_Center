import React, { useMemo, useState } from 'react';
import { Check, CheckCircle2, Search, Users, X, XCircle } from 'lucide-react';
import { batchesApi } from '../api/batchesApi.js';
import { matchesAnyGermanSearch } from '../../../utils/searchNormalize.js';
import {
  CoursePriorityConflictCard,
  detectCoursePriorityConflict,
  extractUserCourseLevels,
} from '../../users/components/CourseLevelPills.jsx';

export default function BulkAssignModal({
  open,
  memberRole = 'student',
  batch,
  candidates = [],
  existingMemberIds = [],
  onClose,
  onCompleted,
}) {
  const [search, setSearch] = useState('');
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [selectedLevels, setSelectedLevels] = useState(
    batch?.enabled_levels?.length ? [batch.enabled_levels[0]] : []
  );
  const [overrideConflict, setOverrideConflict] = useState(false);
  const [coursePriority, setCoursePriority] = useState('student');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');

  const eligibleCandidates = useMemo(() => {
    return candidates
      .filter((u) => !existingMemberIds.includes(u.id))
      .filter((u) => matchesAnyGermanSearch([u.name, u.email, u.branch_name], search));
  }, [candidates, existingMemberIds, search]);

  const bulkCourseConflict = useMemo(() => {
    if (memberRole !== 'student' || selectedUserIds.length === 0 || !batch) {
      return { hasConflict: false, studentLevels: [], batchLevels: [], affectedCount: 0 };
    }
    const chosenStudents = candidates.filter((u) => selectedUserIds.includes(u.id));
    const conflicting = [];
    const allStudentLevels = new Set();
    const allBatchLevels = new Set();
    for (const s of chosenStudents) {
      const sLevels = extractUserCourseLevels(s);
      if (sLevels.length === 0) continue;
      const effectiveBatches = [...(s.batches || []), batch];
      const check = detectCoursePriorityConflict(sLevels, effectiveBatches);
      if (check.hasConflict) {
        conflicting.push(s);
        check.studentLevels.forEach((l) => allStudentLevels.add(l));
        check.batchLevels.forEach((l) => allBatchLevels.add(l));
      }
    }
    return {
      hasConflict: conflicting.length > 0,
      studentLevels: [...allStudentLevels].sort(),
      batchLevels: [...allBatchLevels].sort(),
      affectedCount: conflicting.length,
    };
  }, [memberRole, selectedUserIds, candidates, batch]);

  if (!open || !batch) return null;

  const isBranchValid = (u) => {
    if (memberRole === 'student') {
      return Number(u.branch_id) === Number(batch.branch_id);
    }
    const authIds = (u.authorized_branch_ids || []).map(Number);
    return authIds.includes(Number(batch.branch_id)) || Number(u.branch_id) === Number(batch.branch_id);
  };

  const toggleUser = (id) => {
    setSelectedUserIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleLevel = (lvl) => {
    setSelectedLevels((prev) => (prev.includes(lvl) ? prev.filter((x) => x !== lvl) : [...prev, lvl]));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (selectedUserIds.length === 0) {
      setError(`Select at least one ${memberRole}.`);
      return;
    }
    if (selectedLevels.length === 0) {
      setError('Select at least one enabled course level.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await batchesApi.bulkAssignMembers(batch.id, {
        memberRole,
        userIds: selectedUserIds,
        levels: selectedLevels,
        overrideConflict,
        coursePriority: bulkCourseConflict.hasConflict ? coursePriority : 'student',
        reason,
      });
      setSummary(res.summary);
      onCompleted?.(res.batch);
    } catch (err) {
      setError(err.message || 'Bulk assignment failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (submitting) return;
    setSummary(null);
    setSelectedUserIds([]);
    setSearch('');
    setReason('');
    setError('');
    onClose();
  };

  return (
    <div className="portal-modal-backdrop" onClick={handleClose}>
      <div className="portal-modal manage-modal" style={{ maxWidth: 660 }} onClick={(e) => e.stopPropagation()}>
        <div className="manage-modal-header">
          <div className="manage-modal-user">
            <div className="manage-modal-avatar">
              <Users size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--text-primary)' }}>
                Bulk Assign {memberRole === 'teacher' ? 'Teachers' : 'Students'} — {batch.name}
              </h3>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                Branch: {batch.branch_name || 'Unassigned'} · Each member is validated individually
              </div>
            </div>
          </div>
          <button type="button" className="manage-modal-close" onClick={handleClose} disabled={submitting} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        {summary ? (
          <>
            <div className="manage-modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="manage-modal-section">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: '#16a34a', marginBottom: 8 }}>
                    <CheckCircle2 size={16} />
                    Assigned ({summary.succeeded.length})
                  </div>
                  {summary.succeeded.length === 0 ? (
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>None</div>
                  ) : (
                    summary.succeeded.map((s) => (
                      <div key={s.userId} style={{ fontSize: '0.83rem', padding: '4px 0' }}>
                        {s.name} ({s.levels.join(', ')})
                      </div>
                    ))
                  )}
                </div>
                <div className="manage-modal-section">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: '#dc2626', marginBottom: 8 }}>
                    <XCircle size={16} />
                    Skipped / Failed ({summary.failed.length})
                  </div>
                  {summary.failed.length === 0 ? (
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>None</div>
                  ) : (
                    summary.failed.map((f) => (
                      <div key={f.userId} style={{ fontSize: '0.82rem', padding: '5px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                        <strong>{f.name}</strong>: <span style={{ color: 'var(--text-secondary)' }}>{f.reason}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
            <div className="manage-modal-footer">
              <button type="button" className="portal-btn-primary" onClick={handleClose}>
                Done
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={handleSubmit} className="manage-modal-form">
            <div className="manage-modal-body">
              {error && <div className="portal-alert-error">{error}</div>}

              <div>
                <div className="manage-modal-section-title">1. Assign Course Levels *</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {(batch.enabled_levels || []).map((lvl) => {
                    const active = selectedLevels.includes(lvl);
                    return (
                      <button
                        key={lvl}
                        type="button"
                        className={`portal-chip ${active ? 'active' : ''}`}
                        onClick={() => toggleLevel(lvl)}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                      >
                        {active && <Check size={13} />}
                        {lvl}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span className="manage-modal-section-title" style={{ marginBottom: 0 }}>
                    2. Select {memberRole === 'teacher' ? 'Teachers' : 'Students'} ({selectedUserIds.length} selected)
                  </span>
                </div>
                <div className="portal-header-search" style={{ marginBottom: 10 }}>
                  <Search size={14} className="portal-header-search-icon" />
                  <input
                    className="portal-header-search-input"
                    style={{ width: '100%' }}
                    placeholder="Search by name, email, or branch..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <div style={{ maxHeight: 220, overflowY: 'auto', border: '1px solid var(--border-subtle)', borderRadius: 10, padding: 6 }}>
                  {eligibleCandidates.length === 0 ? (
                    <div style={{ padding: 16, textAlign: 'center', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                      No unassigned {memberRole}s found.
                    </div>
                  ) : (
                    eligibleCandidates.map((u) => {
                      const checked = selectedUserIds.includes(u.id);
                      const branchOk = isBranchValid(u);
                      return (
                        <label
                          key={u.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 10,
                            padding: '8px 10px',
                            borderRadius: 8,
                            cursor: 'pointer',
                            background: checked ? 'var(--accent-blue-soft)' : 'transparent',
                          }}
                        >
                          <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <input type="checkbox" checked={checked} onChange={() => toggleUser(u.id)} />
                            <span>
                              <strong style={{ fontSize: '0.86rem' }}>{u.name}</strong>
                              <span style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                                {u.email} · {u.branch_name || 'No branch'}
                              </span>
                            </span>
                          </span>
                          {!branchOk && (
                            <span className="portal-badge amber" style={{ fontSize: '0.7rem' }}>
                              Branch mismatch
                            </span>
                          )}
                        </label>
                      );
                    })
                  )}
                </div>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={overrideConflict}
                  onChange={(e) => setOverrideConflict(e.target.checked)}
                />
                Allow overriding schedule/capacity conflicts with reason
              </label>

              {overrideConflict && (
                <input
                  className="auth-input"
                  placeholder="Reason for override (recorded in audit log)"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              )}

              {bulkCourseConflict.hasConflict && (
                <CoursePriorityConflictCard
                  studentLevels={bulkCourseConflict.studentLevels}
                  batchLevels={bulkCourseConflict.batchLevels}
                  priority={coursePriority}
                  onChange={setCoursePriority}
                  subjectLabel={`${bulkCourseConflict.affectedCount} selected student(s)`}
                />
              )}
            </div>

            <div className="manage-modal-footer">
              <button type="button" className="portal-btn-outline" onClick={handleClose} disabled={submitting}>
                Cancel
              </button>
              <button type="submit" className="portal-btn-primary" disabled={submitting}>
                {submitting ? 'Assigning...' : `Assign ${selectedUserIds.length || ''} Selected`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
