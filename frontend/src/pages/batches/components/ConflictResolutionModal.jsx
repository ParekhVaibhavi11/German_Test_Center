import React, { useState } from 'react';
import { AlertTriangle, CalendarClock, X } from 'lucide-react';

export default function ConflictResolutionModal({
  conflictState,
  onClose,
  onOverride,
  onRemoveAndAssign,
}) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  if (!conflictState) return null;
  const { member, conflicts = [], message, code, requestedLevels = [], batchName } = conflictState;
  const conflictingBatchIds = [...new Set(conflicts.map((c) => c.existingBatchId).filter(Boolean))];

  const runAction = async (fn) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="portal-modal-backdrop" onClick={() => !busy && onClose()}>
      <div className="portal-modal manage-modal" style={{ maxWidth: 620 }} onClick={(e) => e.stopPropagation()}>
        <div className="manage-modal-header">
          <div className="manage-modal-user">
            <div className="manage-modal-avatar" style={{ background: 'rgba(245, 158, 11, 0.16)', color: '#d97706' }}>
              <AlertTriangle size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--text-primary)' }}>
                {code === 'CAPACITY_REACHED' ? 'Batch Capacity Reached' : 'Schedule Conflict Detected'}
              </h3>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                {member ? `${member.name} (${member.role})` : batchName}
              </div>
            </div>
          </div>
          <button type="button" className="manage-modal-close" onClick={onClose} disabled={busy} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="manage-modal-body">
          <div className="portal-alert-error" style={{ background: 'rgba(245, 158, 11, 0.1)', borderColor: '#f59e0b', color: 'var(--text-primary)' }}>
            {message}
          </div>

          {conflicts.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {conflicts.map((c, idx) => (
                <div
                  key={`${c.existingBatchId}-${idx}`}
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--bg-subtle)',
                    fontSize: '0.84rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>
                    <CalendarClock size={15} color="#d97706" />
                    {c.userName ? `${c.userName} — ` : ''}Overlaps on {(c.overlappingDays || []).join(', ')}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, color: 'var(--text-secondary)' }}>
                    <div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Existing Batch</div>
                      <strong>{c.existingBatchName}</strong> ({c.existingLevel}) · {c.existingTime}
                    </div>
                    {c.requestedBatchName && (
                      <div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Requested Batch</div>
                        <strong>{c.requestedBatchName}</strong> ({c.requestedLevel || requestedLevels.join(', ')}) · {c.requestedTime}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="auth-field" style={{ marginBottom: 0 }}>
            <label>Resolution / Override Reason (recorded in Audit Log)</label>
            <input
              className="auth-input"
              placeholder="e.g. Approved exception or transferring student to morning batch"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
        </div>

        <div className="manage-modal-footer" style={{ flexWrap: 'wrap' }}>
          <button type="button" className="portal-btn-outline" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          {onRemoveAndAssign && conflictingBatchIds.length > 0 && (
            <button
              type="button"
              className="portal-btn-outline"
              disabled={busy}
              onClick={() => runAction(() => onRemoveAndAssign(conflictingBatchIds, reason))}
            >
              Remove from Conflicting Batch &amp; Assign
            </button>
          )}
          {onOverride && (
            <button
              type="button"
              className="portal-btn-primary"
              disabled={busy}
              onClick={() => runAction(() => onOverride(reason))}
            >
              {busy ? 'Applying...' : 'Override & Proceed'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
