import React, { useMemo, useState } from 'react';
import { Check, Pencil, Plus, Search, Trash2, Users, X } from 'lucide-react';
import { batchesApi } from '../api/batchesApi.js';
import { matchesAnyGermanSearch } from '../../../utils/searchNormalize.js';
import BulkAssignModal from './BulkAssignModal.jsx';
import ConflictResolutionModal from './ConflictResolutionModal.jsx';
import { CoursePriorityConflictCard } from '../../users/components/CourseLevelPills.jsx';

export default function BatchMembersTab({ batch, memberRole = 'student', candidates = [], onBatchUpdated }) {
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [showBulk, setShowBulk] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedLevels, setSelectedLevels] = useState(
    batch.enabled_levels?.length ? [batch.enabled_levels[0]] : []
  );
  const [editingMember, setEditingMember] = useState(null);
  const [editLevels, setEditLevels] = useState([]);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [removeReason, setRemoveReason] = useState('');
  const [conflictState, setConflictState] = useState(null);
  const [coursePriorityConflict, setCoursePriorityConflict] = useState(null);
  const [coursePriorityChoice, setCoursePriorityChoice] = useState('student');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const members = useMemo(
    () => (batch.members || []).filter((m) => m.member_role === memberRole),
    [batch.members, memberRole]
  );

  const existingMemberIds = useMemo(() => members.map((m) => m.id), [members]);

  const filteredMembers = useMemo(() => {
    return members.filter((m) => {
      const matchesSearch = matchesAnyGermanSearch([m.name, m.email], search);
      const matchesLevel =
        !levelFilter || (m.assigned_levels || []).includes(levelFilter);
      return matchesSearch && matchesLevel;
    });
  }, [members, search, levelFilter]);

  const eligibleSingleCandidates = useMemo(
    () => candidates.filter((u) => !existingMemberIds.includes(u.id)),
    [candidates, existingMemberIds]
  );

  const isBranchValid = (u) => {
    if (!u) return false;
    if (memberRole === 'student') {
      return Number(u.branch_id) === Number(batch.branch_id);
    }
    const authIds = (u.authorized_branch_ids || []).map(Number);
    return authIds.includes(Number(batch.branch_id)) || Number(u.branch_id) === Number(batch.branch_id);
  };

  const toggleLevel = (lvl, list, setter) => {
    setter(list.includes(lvl) ? list.filter((x) => x !== lvl) : [...list, lvl]);
  };

  const handleAssignSingle = async (e) => {
    e.preventDefault();
    setError('');
    if (!selectedUserId) {
      setError(`Please select a ${memberRole}.`);
      return;
    }
    if (selectedLevels.length === 0) {
      setError('Select at least one course level.');
      return;
    }
    const candidate = candidates.find((u) => String(u.id) === String(selectedUserId));
    if (!isBranchValid(candidate)) {
      setError(
        memberRole === 'student'
          ? `Branch mismatch: ${candidate?.name} belongs to "${candidate?.branch_name || 'Unassigned'}", not "${batch.branch_name}".`
          : `Teacher ${candidate?.name} is not authorized for branch "${batch.branch_name}".`
      );
      return;
    }

    setSaving(true);
    try {
      const res = await batchesApi.assignMember(batch.id, {
        userId: Number(selectedUserId),
        memberRole,
        levels: selectedLevels,
      });
      onBatchUpdated(res.batch);
      setShowAdd(false);
      setSelectedUserId('');
    } catch (err) {
      const details = err.data?.details;
      if (err.status === 409 && details && details.code === 'COURSE_PRIORITY_CONFLICT') {
        setCoursePriorityChoice('student');
        setCoursePriorityConflict({
          ...details,
          pendingPayload: {
            userId: Number(selectedUserId),
            memberRole,
            levels: selectedLevels,
          },
        });
      } else if (err.status === 409 && details && (details.code === 'SCHEDULE_CONFLICT' || details.code === 'CAPACITY_REACHED')) {
        setConflictState({
          ...details,
          message: err.message,
          pendingPayload: {
            userId: Number(selectedUserId),
            memberRole,
            levels: selectedLevels,
          },
          requestedLevels: selectedLevels,
        });
      } else {
        setError(err.message || `Failed to assign ${memberRole}`);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateMemberCourses = async (e) => {
    e.preventDefault();
    if (!editingMember || editLevels.length === 0) return;
    setSaving(true);
    setError('');
    try {
      const res = await batchesApi.updateMemberCourses(batch.id, editingMember.id, editLevels);
      onBatchUpdated(res.batch);
      setEditingMember(null);
    } catch (err) {
      setError(err.message || 'Failed to update course levels');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmRemove = async () => {
    if (!removeTarget) return;
    setSaving(true);
    setError('');
    try {
      const res = await batchesApi.removeMember(batch.id, removeTarget.id, removeReason);
      onBatchUpdated(res.batch);
      setRemoveTarget(null);
      setRemoveReason('');
    } catch (err) {
      setError(err.message || 'Failed to remove member');
    } finally {
      setSaving(false);
    }
  };

  const labelPlural = memberRole === 'teacher' ? 'Teachers' : 'Students';
  const labelSingular = memberRole === 'teacher' ? 'Teacher' : 'Student';

  return (
    <div>
      {/* Toolbar */}
      <div className="portal-toolbar" style={{ marginBottom: 14 }}>
        <div className="portal-header-search" style={{ flex: '1 1 240px', maxWidth: 340 }}>
          <Search size={14} className="portal-header-search-icon" />
          <input
            className="portal-header-search-input"
            style={{ width: '100%' }}
            placeholder={`Search ${labelPlural.toLowerCase()}...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="portal-select"
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value)}
        >
          <option value="">All Levels</option>
          {(batch.enabled_levels || []).map((lvl) => (
            <option key={lvl} value={lvl}>
              {lvl}
            </option>
          ))}
        </select>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="portal-btn-outline"
            onClick={() => setShowBulk(true)}
            disabled={batch.status === 'archived'}
          >
            <Users size={14} />
            Bulk Assign
          </button>
          <button
            type="button"
            className="portal-btn-primary"
            onClick={() => {
              setError('');
              setSelectedUserId('');
              setSelectedLevels(batch.enabled_levels?.length ? [batch.enabled_levels[0]] : []);
              setShowAdd(true);
            }}
            disabled={batch.status === 'archived'}
          >
            <Plus size={14} />
            Add {labelSingular}
          </button>
        </div>
      </div>

      {error && <div className="portal-alert-error" style={{ marginBottom: 12 }}>{error}</div>}

      {/* Members Table */}
      <div className="portal-table-wrap">
        <table className="portal-table">
          <thead>
            <tr>
              <th>{labelSingular}</th>
              <th>Branch</th>
              <th>{memberRole === 'teacher' ? 'Teaching Levels' : 'Course Levels'}</th>
              <th>Other Batches</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredMembers.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>
                  No {labelPlural.toLowerCase()} assigned to this batch yet.
                </td>
              </tr>
            ) : (
              filteredMembers.map((m) => (
                <tr key={m.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{m.name}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{m.email}</div>
                  </td>
                  <td>{m.branch_name || '—'}</td>
                  <td>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                      {(m.assigned_levels || []).map((lvl) => (
                        <span key={lvl} className="portal-badge indigo">
                          {lvl}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td>
                    {(m.other_batches || []).length === 0 ? (
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>None</span>
                    ) : (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {m.other_batches.map((ob) => (
                          <span key={ob.id} className="portal-badge" style={{ background: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}>
                            {ob.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                      <button
                        type="button"
                        className="portal-btn-outline"
                        style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                        onClick={() => {
                          setEditingMember(m);
                          setEditLevels(m.assigned_levels || []);
                        }}
                      >
                        <Pencil size={13} />
                        Levels
                      </button>
                      <button
                        type="button"
                        className="portal-btn-outline"
                        style={{ padding: '5px 10px', fontSize: '0.78rem', color: '#dc2626' }}
                        onClick={() => {
                          setRemoveTarget(m);
                          setRemoveReason('');
                        }}
                      >
                        <Trash2 size={13} />
                        Remove
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add Single Member Modal */}
      {showAdd && (
        <div className="portal-modal-backdrop" onClick={() => !saving && setShowAdd(false)}>
          <div className="portal-modal manage-modal" style={{ maxWidth: 500 }} onClick={(e) => e.stopPropagation()}>
            <div className="manage-modal-header">
              <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Add {labelSingular} to {batch.name}</h3>
              <button type="button" className="manage-modal-close" onClick={() => setShowAdd(false)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleAssignSingle} className="manage-modal-form">
              <div className="manage-modal-body">
                {error && <div className="portal-alert-error">{error}</div>}
                <div className="auth-field" style={{ marginBottom: 0 }}>
                  <label>Select {labelSingular} *</label>
                  <select
                    className="auth-input"
                    required
                    value={selectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                  >
                    <option value="">Choose {labelSingular.toLowerCase()}...</option>
                    {eligibleSingleCandidates.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.email}) — {u.branch_name || 'No branch'}
                        {!isBranchValid(u) ? ' [Branch Mismatch]' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="manage-modal-section-title">Assign Course Levels *</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {(batch.enabled_levels || []).map((lvl) => {
                      const active = selectedLevels.includes(lvl);
                      return (
                        <button
                          key={lvl}
                          type="button"
                          className={`portal-chip ${active ? 'active' : ''}`}
                          onClick={() => toggleLevel(lvl, selectedLevels, setSelectedLevels)}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                        >
                          {active && <Check size={13} />}
                          {lvl}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div className="manage-modal-footer">
                <button type="button" className="portal-btn-outline" onClick={() => setShowAdd(false)}>
                  Cancel
                </button>
                <button type="submit" className="portal-btn-primary" disabled={saving}>
                  {saving ? 'Assigning...' : `Add ${labelSingular}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Member Course Levels Modal */}
      {editingMember && (
        <div className="portal-modal-backdrop" onClick={() => !saving && setEditingMember(null)}>
          <div className="portal-modal manage-modal" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <div className="manage-modal-header">
              <h3 style={{ margin: 0, fontSize: '1.02rem' }}>
                Update Levels — {editingMember.name}
              </h3>
              <button type="button" className="manage-modal-close" onClick={() => setEditingMember(null)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleUpdateMemberCourses} className="manage-modal-form">
              <div className="manage-modal-body">
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {(batch.enabled_levels || []).map((lvl) => {
                    const active = editLevels.includes(lvl);
                    return (
                      <button
                        key={lvl}
                        type="button"
                        className={`portal-chip ${active ? 'active' : ''}`}
                        onClick={() => toggleLevel(lvl, editLevels, setEditLevels)}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                      >
                        {active && <Check size={13} />}
                        {lvl}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="manage-modal-footer">
                <button type="button" className="portal-btn-outline" onClick={() => setEditingMember(null)}>
                  Cancel
                </button>
                <button type="submit" className="portal-btn-primary" disabled={saving || editLevels.length === 0}>
                  {saving ? 'Saving...' : 'Save Levels'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Remove Member Confirmation */}
      {removeTarget && (
        <div className="portal-modal-backdrop" onClick={() => !saving && setRemoveTarget(null)}>
          <div className="portal-modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0 }}>Remove {labelSingular}</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.5 }}>
              Remove <strong>{removeTarget.name}</strong> from <strong>{batch.name}</strong>? Historical exam attempts, results, and audit records will be preserved.
            </p>
            <div className="auth-field">
              <label>Reason (Optional)</label>
              <input
                className="auth-input"
                placeholder="e.g. Transferred to evening batch"
                value={removeReason}
                onChange={(e) => setRemoveReason(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="portal-btn-outline" onClick={() => setRemoveTarget(null)}>
                Cancel
              </button>
              <button type="button" className="portal-btn-primary" style={{ background: '#A8312D', borderColor: '#A8312D' }} onClick={handleConfirmRemove} disabled={saving}>
                {saving ? 'Removing...' : 'Yes, Remove'}
              </button>
            </div>
          </div>
        </div>
      )}

      <BulkAssignModal
        open={showBulk}
        memberRole={memberRole}
        batch={batch}
        candidates={candidates}
        existingMemberIds={existingMemberIds}
        onClose={() => setShowBulk(false)}
        onCompleted={(updated) => onBatchUpdated(updated)}
      />

      <ConflictResolutionModal
        conflictState={conflictState}
        onClose={() => setConflictState(null)}
        onOverride={async (reason) => {
          const res = await batchesApi.assignMember(batch.id, {
            ...conflictState.pendingPayload,
            overrideConflict: true,
            reason,
          });
          onBatchUpdated(res.batch);
          setConflictState(null);
          setShowAdd(false);
          setSelectedUserId('');
        }}
        onRemoveAndAssign={async (conflictingBatchIds, reason) => {
          const res = await batchesApi.assignMember(batch.id, {
            ...conflictState.pendingPayload,
            removeConflictingBatchIds: conflictingBatchIds,
            reason,
          });
          onBatchUpdated(res.batch);
          setConflictState(null);
          setShowAdd(false);
          setSelectedUserId('');
        }}
      />

      {coursePriorityConflict && (
        <div
          className="portal-modal-backdrop"
          onClick={() => !saving && setCoursePriorityConflict(null)}
        >
          <div className="portal-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0, marginBottom: 6 }}>Confirm Course Priority</h3>
            <CoursePriorityConflictCard
              studentLevels={coursePriorityConflict.studentLevels || []}
              batchLevels={coursePriorityConflict.batchLevels || []}
              priority={coursePriorityChoice}
              onChange={setCoursePriorityChoice}
              subjectLabel={coursePriorityConflict.member?.name || 'This student'}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
              <button
                type="button"
                className="portal-btn-outline"
                disabled={saving}
                onClick={() => setCoursePriorityConflict(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="portal-btn-primary"
                disabled={saving}
                onClick={async () => {
                  setSaving(true);
                  try {
                    const res = await batchesApi.assignMember(batch.id, {
                      ...coursePriorityConflict.pendingPayload,
                      coursePriority: coursePriorityChoice,
                    });
                    onBatchUpdated(res.batch);
                    setCoursePriorityConflict(null);
                    setShowAdd(false);
                    setSelectedUserId('');
                  } catch (retryErr) {
                    const details = retryErr.data?.details;
                    if (
                      retryErr.status === 409 &&
                      details &&
                      (details.code === 'SCHEDULE_CONFLICT' || details.code === 'CAPACITY_REACHED')
                    ) {
                      setCoursePriorityConflict(null);
                      setConflictState({
                        ...details,
                        message: retryErr.message,
                        pendingPayload: {
                          ...coursePriorityConflict.pendingPayload,
                          coursePriority: coursePriorityChoice,
                        },
                        requestedLevels: coursePriorityConflict.pendingPayload.levels,
                      });
                    } else {
                      setError(retryErr.message || 'Failed to assign member');
                      setCoursePriorityConflict(null);
                    }
                  } finally {
                    setSaving(false);
                  }
                }}
              >
                {saving ? 'Assigning...' : 'Confirm & Assign'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
