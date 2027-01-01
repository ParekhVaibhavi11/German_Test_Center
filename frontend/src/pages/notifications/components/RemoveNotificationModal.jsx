import React, { useEffect, useState } from 'react';
import { EyeOff, Trash2, Users } from 'lucide-react';
import Modal from '../../../components/common/Modal.jsx';

export default function RemoveNotificationModal({
  prompt,
  user,
  busy = false,
  onClose,
  onApply,
}) {
  const isAllMode = prompt?.mode === 'all';
  const item = prompt?.item || null;
  const isAdmin = user?.role === 'admin';
  const canDismissForMe =
    isAllMode || !item?.expires_at || item?.created_by === user?.id;
  const canDeleteForAll =
    isAllMode || isAdmin || item?.created_by === user?.id;

  const defaultScope = canDismissForMe ? 'me' : 'students';
  const [scope, setScope] = useState(defaultScope);

  useEffect(() => {
    if (prompt) {
      setScope(canDismissForMe ? 'me' : 'students');
    }
  }, [prompt, canDismissForMe]);

  if (!prompt) return null;

  const options = [
    canDismissForMe && {
      id: 'me',
      label: 'Remove for me only',
      description: isAllMode
        ? 'Clears notifications from your own inbox only.'
        : 'Hides this notification from your inbox only.',
      Icon: EyeOff,
      danger: false,
    },
    {
      id: 'students',
      label: 'Remove from students',
      description: isAllMode
        ? 'Hides all student notifications for students while keeping them for staff.'
        : 'Hides this notification from students while keeping it visible to staff.',
      Icon: Users,
      danger: false,
    },
    canDeleteForAll && {
      id: 'all',
      label: 'Remove for everyone (All)',
      description: isAllMode
        ? 'Permanently deletes all removable notifications for all recipients.'
        : 'Permanently deletes this notification for all recipients.',
      Icon: Trash2,
      danger: true,
    },
  ].filter(Boolean);

  return (
    <Modal
      open={Boolean(prompt)}
      portal={true}
      maxWidth={460}
      title={isAllMode ? 'Clear notifications' : 'Remove notification'}
      onClose={busy ? undefined : onClose}
    >
      <p style={{ margin: '0 0 14px', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
        {isAllMode ? (
          'Select how you want to clear these notifications, then click Apply:'
        ) : (
          <>
            Select how to remove <strong>{item?.title}</strong>, then click Apply:
          </>
        )}
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
        {options.map((opt) => {
          const selected = scope === opt.id;
          const Icon = opt.Icon;
          const borderColor = selected
            ? opt.danger
              ? '#b91c1c'
              : 'var(--accent-blue, #4f46e5)'
            : 'var(--border-subtle, #e2e8f0)';
          const bg = selected
            ? opt.danger
              ? 'rgba(185, 28, 28, 0.06)'
              : 'rgba(79, 70, 229, 0.06)'
            : 'var(--bg-surface, #ffffff)';

          return (
            <label
              key={opt.id}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                padding: '10px 12px',
                borderRadius: 10,
                border: `1.5px solid ${borderColor}`,
                background: bg,
                cursor: busy ? 'not-allowed' : 'pointer',
                transition: 'border-color 0.15s ease, background 0.15s ease',
              }}
            >
              <input
                type="radio"
                name="notif-remove-scope"
                value={opt.id}
                checked={selected}
                disabled={busy}
                onChange={() => setScope(opt.id)}
                style={{ marginTop: 3 }}
              />
              <span style={{ flex: 1 }}>
                <span
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    fontWeight: 600,
                    fontSize: '0.88rem',
                    color: opt.danger && selected ? '#b91c1c' : 'var(--text-primary, #0f172a)',
                  }}
                >
                  <Icon size={14} />
                  {opt.label}
                </span>
                <span
                  style={{
                    display: 'block',
                    marginTop: 2,
                    fontSize: '0.77rem',
                    color: 'var(--text-muted, #64748b)',
                  }}
                >
                  {opt.description}
                </span>
              </span>
            </label>
          );
        })}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
        <button
          type="button"
          className="portal-btn-outline"
          disabled={busy}
          onClick={onClose}
        >
          Cancel
        </button>
        <button
          type="button"
          className="portal-btn-primary"
          style={
            scope === 'all'
              ? { background: '#b91c1c', borderColor: '#b91c1c' }
              : undefined
          }
          disabled={busy}
          onClick={() => onApply?.(scope)}
        >
          {busy ? 'Applying…' : 'Apply'}
        </button>
      </div>
    </Modal>
  );
}
