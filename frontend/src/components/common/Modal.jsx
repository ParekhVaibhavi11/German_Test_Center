import React from 'react';

export default function Modal({ open, onClose, title, maxWidth = 480, children }) {
  if (!open) return null;
  return (
    <div className="portal-modal-backdrop" onClick={onClose}>
      <div
        className="portal-modal"
        style={{ maxWidth, maxHeight: '90vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        {title && <h3>{title}</h3>}
        {children}
      </div>
    </div>
  );
}
