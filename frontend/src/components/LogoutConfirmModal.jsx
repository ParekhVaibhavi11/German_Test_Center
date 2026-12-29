import React from 'react';
import { LogOut, X } from 'lucide-react';
import './LogoutConfirmModal.css';

export default function LogoutConfirmModal({
  isOpen,
  onConfirm,
  onCancel,
  userName,
  isLoggingOut = false,
  error = null,
}) {
  if (!isOpen) return null;

  return (
    <div
      className="logout-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-title"
    >
      <div className="logout-modal-card">
        <button
          type="button"
          className="logout-modal-close"
          onClick={onCancel}
          disabled={isLoggingOut}
          aria-label="Cancel and close dialog"
        >
          <X size={18} />
        </button>

        <div className="logout-icon-bubble">
          <LogOut size={28} className="logout-icon" />
        </div>

        <h2 id="logout-title" className="logout-title">
          Sign Out?
        </h2>

        <p className="logout-description">
          Are you sure you want to log out{userName ? ` from ${userName}` : ''}? Any unsaved active
          practice progress or changes will be safely closed.
        </p>

        {error && (
          <p
            style={{
              color: 'var(--color-danger, #dc2626)',
              background: 'var(--color-danger-soft, #fef2f2)',
              border: '1px solid var(--color-border, #fecaca)',
              borderRadius: '6px',
              padding: '8px 12px',
              fontSize: '0.875rem',
              margin: '0 0 16px 0',
              textAlign: 'left',
            }}
          >
            {error}
          </p>
        )}

        <div className="logout-modal-actions">
          <button
            type="button"
            className="logout-cancel-btn"
            onClick={onCancel}
            disabled={isLoggingOut}
          >
            Cancel
          </button>
          <button
            type="button"
            className="logout-confirm-btn"
            onClick={onConfirm}
            disabled={isLoggingOut}
          >
            {isLoggingOut ? 'Signing out...' : 'Log Out'}
          </button>
        </div>
      </div>
    </div>
  );
}
