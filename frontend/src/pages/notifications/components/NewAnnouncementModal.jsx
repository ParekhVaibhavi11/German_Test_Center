import React, { useState } from 'react';
import { Megaphone } from 'lucide-react';
import { apiRequest } from '../../../shared/api/client.js';
import Modal from '../../../components/common/Modal.jsx';
import '../NotificationCenter.css';

export default function NewAnnouncementModal({ open, onClose, onSuccess }) {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetRole, setTargetRole] = useState('all');
  const [severity, setSeverity] = useState('info');
  const [category, setCategory] = useState('');
  const [requiresConfirmation, setRequiresConfirmation] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    setBusy(true);
    setError('');
    try {
      await apiRequest('/notifications', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          message: message.trim(),
          targetRole,
          severity,
          category: category.trim() || null,
          requiresConfirmation,
        }),
      });
      setTitle('');
      setMessage('');
      setTargetRole('all');
      setSeverity('info');
      setCategory('');
      setRequiresConfirmation(false);
      onClose?.();
      await onSuccess?.();
      window.dispatchEvent(new Event('german-notifications-changed'));
    } catch (err) {
      setError(err.message || 'Failed to send announcement');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      portal
      title="New announcement"
      onClose={busy ? undefined : onClose}
    >
      <form className="notif-modal-form" onSubmit={handleSubmit}>
        {error && (
          <div className="notif-form-error" role="alert">
            {error}
          </div>
        )}

        <div className="notif-form-row">
          <div className="notif-form-group">
            <label htmlFor="notif-audience">Audience</label>
            <select
              id="notif-audience"
              value={targetRole}
              onChange={(event) => setTargetRole(event.target.value)}
            >
              <option value="all">Everyone</option>
              <option value="student">Students</option>
              <option value="teacher">Teachers</option>
            </select>
          </div>
          <div className="notif-form-group">
            <label htmlFor="notif-severity">Type</label>
            <select
              id="notif-severity"
              value={severity}
              onChange={(event) => setSeverity(event.target.value)}
            >
              <option value="info">Info</option>
              <option value="warning">Important</option>
              <option value="critical">Critical</option>
              <option value="success">Update</option>
            </select>
          </div>
        </div>

        <div className="notif-form-row">
          <div className="notif-form-group">
            <label htmlFor="notif-category">Category (optional)</label>
            <input
              id="notif-category"
              maxLength={40}
              placeholder="e.g. Exam, Schedule"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            />
          </div>
          <div className="notif-form-checkbox-group">
            <label className="notif-checkbox-label">
              <input
                type="checkbox"
                checked={requiresConfirmation}
                onChange={(event) => setRequiresConfirmation(event.target.checked)}
              />
              Require confirmation
            </label>
            <span className="notif-help-text">Shows in recipients&apos; Needs confirmation tab</span>
          </div>
        </div>

        <div className="notif-form-group">
          <label htmlFor="notif-title">Title</label>
          <input
            id="notif-title"
            required
            maxLength={160}
            placeholder="e.g. Updated test"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </div>

        <div className="notif-form-group">
          <label htmlFor="notif-message">Message</label>
          <textarea
            id="notif-message"
            required
            rows={4}
            maxLength={2000}
            placeholder="Write your announcement..."
            value={message}
            onChange={(event) => setMessage(event.target.value)}
          />
        </div>

        <div className="notif-modal-actions">
          <button
            type="button"
            className="notif-btn notif-btn-secondary"
            disabled={busy}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="notif-btn notif-btn-primary"
            disabled={busy || !title.trim() || !message.trim()}
          >
            <Megaphone size={15} />
            {busy ? 'Sending…' : 'Send announcement'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
