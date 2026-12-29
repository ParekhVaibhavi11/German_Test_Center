import React from 'react';
import Modal from '../../../../components/common/Modal.jsx';
import '../exam-presentation.css';

export function AttemptConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  confirmTone = 'primary',
  onConfirm,
  onCancel,
}) {
  const confirmClass = confirmTone === 'danger' ? 'danger-button' : 'primary-button';

  return (
    <Modal open={open} onClose={onCancel} title={title} portal className="attempt-confirm-card">
      <p className="logout-description">{message}</p>
      <div className="logout-modal-actions">
        <button type="button" className="secondary-button" onClick={onCancel}>
          {cancelLabel}
        </button>
        <button type="button" className={confirmClass} onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
