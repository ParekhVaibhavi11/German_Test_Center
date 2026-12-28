import React, { useCallback, useEffect, useState } from 'react';
import { UserCog, X } from 'lucide-react';
import { batchesApi } from '../../../pages/batches/api/batchesApi.js';

export default function TeacherAssignmentsModal({ batch, onClose, onChanged }) {
  const [assigned, setAssigned] = useState([]);
  const [allTeachers, setAllTeachers] = useState([]);
  const [teacherId, setTeacherId] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    if (!batch?.id) return;
    setLoading(true);
    setError('');
    try {
      const [batchRes, teachersRes] = await Promise.all([
        batchesApi.getBatch(batch.id),
        batchesApi.listApprovedUsers('teacher'),
      ]);
      const members = batchRes.batch?.members || [];
      setAssigned(members.filter((m) => m.member_role === 'teacher'));
      setAllTeachers(teachersRes.users || []);
    } catch (err) {
      setError(err.message || 'Failed to load teachers');
    } finally {
      setLoading(false);
    }
  }, [batch?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (!batch) return null;

  const availableTeachers = allTeachers.filter(
    (u) => !assigned.some((t) => Number(t.id) === Number(u.id))
  );

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!teacherId) return;
    setBusy(true);
    setError('');
    try {
      await batchesApi.assignMember(batch.id, {
        userId: Number(teacherId),
        memberRole: 'teacher',
      });
      setTeacherId('');
      await loadData();
      onChanged?.();
    } catch (err) {
      setError(err.message || 'Failed to assign teacher');
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async (teacher) => {
    setBusy(true);
    setError('');
    try {
      await batchesApi.removeMember(batch.id, teacher.id);
      await loadData();
      onChanged?.();
    } catch (err) {
      setError(err.message || 'Failed to remove assignment');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="portal-modal-backdrop" onClick={() => !busy && onClose?.()}>
      <div
        className="portal-modal manage-modal"
        style={{ maxWidth: 480 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="manage-modal-header">
          <div className="manage-modal-user">
            <div className="manage-modal-avatar">
              <UserCog size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--text-primary)' }}>
                Teachers · {batch.name}
              </h3>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                Assign or remove teachers for this batch
              </div>
            </div>
          </div>
          <button
            type="button"
            className="manage-modal-close"
            onClick={onClose}
            disabled={busy}
            aria-label="Close modal"
          >
            <X size={16} />
          </button>
        </div>

        <div className="manage-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {error && <div className="portal-alert-error">{error}</div>}

          {loading ? (
            <div style={{ padding: '16px 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Loading teachers…
            </div>
          ) : assigned.length === 0 ? (
            <div
              style={{
                padding: '14px 16px',
                borderRadius: 10,
                background: 'var(--bg-subtle)',
                color: 'var(--text-muted)',
                fontSize: '0.88rem',
              }}
            >
              No teachers assigned.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {assigned.map((teacher) => (
                <div
                  key={teacher.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-surface)',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                      {teacher.name || teacher.username}
                    </div>
                    {teacher.email && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {teacher.email}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    className="portal-btn-outline"
                    style={{ fontSize: '0.78rem', padding: '6px 10px', whiteSpace: 'nowrap' }}
                    disabled={busy}
                    onClick={() => handleRemove(teacher)}
                  >
                    Remove assignment
                  </button>
                </div>
              ))}
            </div>
          )}

          <form
            onSubmit={handleAssign}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              paddingTop: 10,
              borderTop: '1px solid var(--border-color)',
            }}
          >
            <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Teacher
            </label>
            <select
              className="portal-select"
              style={{ width: '100%' }}
              required
              disabled={busy || availableTeachers.length === 0}
              value={teacherId}
              onChange={(e) => setTeacherId(e.target.value)}
            >
              <option value="">
                {availableTeachers.length === 0 ? 'All teachers already assigned' : 'Select a teacher…'}
              </option>
              {availableTeachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name || t.username} ({t.email})
                </option>
              ))}
            </select>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
              <button type="button" className="portal-btn-outline" onClick={onClose} disabled={busy}>
                Close
              </button>
              <button
                type="submit"
                className="portal-btn-primary"
                disabled={busy || !teacherId}
              >
                {busy ? 'Saving…' : 'Assign teacher'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
