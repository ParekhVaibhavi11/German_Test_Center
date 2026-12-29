import * as notificationsApi from '../api/notificationsApi.js';
import React, { useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Check,
  CheckCircle2,
  Info,
  Megaphone,
} from 'lucide-react';
import Modal from '../../../components/common/Modal.jsx';
import '../NotificationCenter.css';

const AUDIENCE_ROLES = [
  { id: 'student', label: 'Students' },
  { id: 'teacher', label: 'Teachers' },
  { id: 'admin', label: 'Admins' },
];

const SEVERITY_OPTIONS = [
  { id: 'info', label: 'Info', Icon: Info, cls: 'is-info' },
  { id: 'warning', label: 'Important', Icon: AlertTriangle, cls: 'is-warning' },
  { id: 'critical', label: 'Critical', Icon: AlertOctagon, cls: 'is-critical' },
  { id: 'success', label: 'Update', Icon: CheckCircle2, cls: 'is-success' },
];

export default function NewAnnouncementModal({ open, onClose, onSuccess }) {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetRoles, setTargetRoles] = useState(['student', 'teacher', 'admin']);
  const [severity, setSeverity] = useState('info');
  const [category, setCategory] = useState('');
  const [requiresConfirmation, setRequiresConfirmation] = useState(false);
  const [expiresAt, setExpiresAt] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const allSelected = AUDIENCE_ROLES.every((r) => targetRoles.includes(r.id));

  const toggleRole = (roleId) => {
    setTargetRoles((prev) =>
      prev.includes(roleId) ? prev.filter((r) => r !== roleId) : [...prev, roleId]
    );
  };

  const toggleAllRoles = () => {
    setTargetRoles(allSelected ? ['student'] : AUDIENCE_ROLES.map((r) => r.id));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    if (targetRoles.length === 0) {
      setError('Select at least one audience role.');
      return;
    }
    if (expiresAt && Date.parse(expiresAt) <= Date.now()) {
      setError('Expiry date must be in the future.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await notificationsApi.createAnnouncement({
        title: title.trim(),
        message: message.trim(),
        targetRoles,
        severity,
        category: category.trim() || null,
        requiresConfirmation,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
      });
      setTitle('');
      setMessage('');
      setTargetRoles(['student', 'teacher', 'admin']);
      setSeverity('info');
      setCategory('');
      setRequiresConfirmation(false);
      setExpiresAt('');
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
      maxWidth={720}
      title="New announcement"
      onClose={busy ? undefined : onClose}
    >
      <form className="notif-modal-form is-polished" onSubmit={handleSubmit}>
        {error && (
          <div className="notif-form-error" role="alert">
            {error}
          </div>
        )}

        <div className="notif-form-row notif-audience-type-row">
          <div className="notif-form-group">
            <div className="notif-label-row">
              <label>Audience</label>
              <button
                type="button"
                className="notif-inline-link"
                onClick={toggleAllRoles}
              >
                {allSelected ? 'Select specific' : 'Select everyone'}
              </button>
            </div>
            <div className="notif-pill-group" role="group" aria-label="Target audience">
              {AUDIENCE_ROLES.map((r) => {
                const active = targetRoles.includes(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    aria-pressed={active}
                    className={`notif-audience-pill${active ? ' is-active' : ''}`}
                    onClick={() => toggleRole(r.id)}
                  >
                    {active && <Check size={13} aria-hidden="true" />}
                    {r.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="notif-form-group">
            <div className="notif-label-row">
              <label>Type</label>
            </div>
            <div className="notif-severity-grid" role="radiogroup" aria-label="Announcement type">
              {SEVERITY_OPTIONS.map((opt) => {
                const active = severity === opt.id;
                const SevIcon = opt.Icon;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`notif-severity-pill ${opt.cls}${active ? ' is-active' : ''}`}
                    onClick={() => setSeverity(opt.id)}
                  >
                    <SevIcon size={14} aria-hidden="true" />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="notif-form-group">
          <div className="notif-label-row">
            <label htmlFor="notif-title">Title</label>
            <span className="notif-char-count">{title.length}/160</span>
          </div>
          <input
            id="notif-title"
            required
            maxLength={160}
            placeholder="e.g. Updated test schedule"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </div>

        <div className="notif-form-group">
          <div className="notif-label-row">
            <label htmlFor="notif-message">Message</label>
            <span className="notif-char-count">{message.length}/2000</span>
          </div>
          <textarea
            id="notif-message"
            required
            rows={3}
            maxLength={2000}
            placeholder="Write your announcement clearly for recipients..."
            value={message}
            onChange={(event) => setMessage(event.target.value)}
          />
        </div>

        <div className="notif-form-row">
          <div className="notif-form-group">
            <div className="notif-label-row">
              <label htmlFor="notif-category">Category (optional)</label>
            </div>
            <input
              id="notif-category"
              maxLength={40}
              placeholder="e.g. Exam, Schedule"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            />
          </div>
          <div className="notif-form-group">
            <div className="notif-label-row">
              <label htmlFor="notif-expiry">Expiry date (optional)</label>
              {expiresAt && (
                <button
                  type="button"
                  className="notif-inline-link"
                  onClick={() => setExpiresAt('')}
                >
                  Clear
                </button>
              )}
            </div>
            <input
              id="notif-expiry"
              type="datetime-local"
              value={expiresAt}
              onChange={(event) => setExpiresAt(event.target.value)}
            />
            <span className="notif-field-hint">
              Locked from clearing or deletion before expiry except by you
            </span>
          </div>
        </div>

        <label className="notif-confirm-card">
          <input
            type="checkbox"
            checked={requiresConfirmation}
            onChange={(event) => setRequiresConfirmation(event.target.checked)}
          />
          <span className="notif-confirm-copy">
            <strong>Require confirmation</strong>
            <span>Appears in recipients&apos; Needs confirmation tab until confirmed</span>
          </span>
        </label>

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
            disabled={busy || !title.trim() || !message.trim() || targetRoles.length === 0}
          >
            <Megaphone size={15} />
            {busy ? 'Sending…' : 'Send announcement'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
