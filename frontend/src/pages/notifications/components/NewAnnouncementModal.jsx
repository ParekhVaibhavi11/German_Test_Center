import * as notificationsApi from '../api/notificationsApi.js';
import React, { useEffect, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Check,
  CheckCircle2,
  Info,
  Megaphone,
  Users,
} from 'lucide-react';
import { request } from '../../../shared/api/client.js';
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

export default function NewAnnouncementModal({ open, user, onClose, onSuccess }) {
  const isTeacher = user?.role === 'teacher';
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetRoles, setTargetRoles] = useState(['student', 'teacher', 'admin']);
  const [studentScope, setStudentScope] = useState('all'); // 'all' | 'batches'
  const [teacherBatches, setTeacherBatches] = useState([]);
  const [selectedBatchIds, setSelectedBatchIds] = useState([]);
  const [severity, setSeverity] = useState('info');
  const [category, setCategory] = useState('');
  const [requiresConfirmation, setRequiresConfirmation] = useState(false);
  const [expiresAt, setExpiresAt] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !isTeacher) return;
    let cancelled = false;
    request('/teacher/batches')
      .then((res) => {
        if (cancelled) return;
        const list = res.batches || [];
        setTeacherBatches(list);
        setSelectedBatchIds((prev) => (prev.length > 0 ? prev : list.map((b) => b.id)));
      })
      .catch(() => {
        if (!cancelled) setTeacherBatches([]);
      });
    return () => {
      cancelled = true;
    };
  }, [open, isTeacher]);

  const allSelected = AUDIENCE_ROLES.every((r) => targetRoles.includes(r.id));
  const activeSeverity = SEVERITY_OPTIONS.find((s) => s.id === severity) || SEVERITY_OPTIONS[0];
  const SummaryIcon = activeSeverity.Icon;

  const recipientSummary = (() => {
    if (targetRoles.length === 0) return 'No audience selected yet';
    const parts = [];
    if (targetRoles.includes('student')) {
      if (isTeacher && studentScope === 'batches') {
        if (selectedBatchIds.length === 0) {
          parts.push('Students (select at least 1 batch)');
        } else {
          const names = teacherBatches
            .filter((b) => selectedBatchIds.includes(b.id))
            .map((b) => b.name);
          parts.push(
            names.length <= 2
              ? `Students in ${names.join(', ')}`
              : `Students in ${names.length} selected batches`
          );
        }
      } else {
        parts.push('All students');
      }
    }
    if (targetRoles.includes('teacher')) parts.push('Teachers');
    if (targetRoles.includes('admin')) parts.push('Admins');
    return parts.join(' · ');
  })();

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
    const useBatchTarget = isTeacher && targetRoles.includes('student') && studentScope === 'batches';
    if (useBatchTarget && selectedBatchIds.length === 0) {
      setError('Select at least one of your batches, or choose All students.');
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
        targetBatchIds: useBatchTarget ? selectedBatchIds : null,
        severity,
        category: category.trim() || null,
        requiresConfirmation,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
      });
      setTitle('');
      setMessage('');
      setTargetRoles(['student', 'teacher', 'admin']);
      setStudentScope('all');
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
        <div className="notif-compose-summary">
          <span className={`notif-compose-summary-icon ${activeSeverity.cls}`} aria-hidden="true">
            <SummaryIcon size={17} />
          </span>
          <div className="notif-compose-summary-copy">
            <strong>{activeSeverity.label} announcement</strong>
            <span>Sending to: {recipientSummary}</span>
          </div>
        </div>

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

        {isTeacher && targetRoles.includes('student') && (
          <div className="notif-scope-card">
            <div className="notif-label-row">
              <label>
                Student Scope
                {studentScope === 'batches' && teacherBatches.length > 0 && (
                  <span style={{ fontWeight: 500, color: 'var(--color-text-secondary)', marginLeft: 6 }}>
                    ({selectedBatchIds.length} of {teacherBatches.length} selected)
                  </span>
                )}
              </label>
              {studentScope === 'batches' && teacherBatches.length > 0 && (
                <button
                  type="button"
                  className="notif-inline-link"
                  onClick={() =>
                    setSelectedBatchIds(
                      selectedBatchIds.length === teacherBatches.length
                        ? []
                        : teacherBatches.map((b) => b.id)
                    )
                  }
                >
                  {selectedBatchIds.length === teacherBatches.length ? 'Clear batches' : 'Select all batches'}
                </button>
              )}
            </div>
            <div className="notif-segmented" role="radiogroup" aria-label="Student audience scope">
              <button
                type="button"
                role="radio"
                aria-checked={studentScope === 'all'}
                className={`notif-segmented-btn${studentScope === 'all' ? ' is-active' : ''}`}
                onClick={() => setStudentScope('all')}
              >
                <Users size={13} aria-hidden="true" />
                All students
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={studentScope === 'batches'}
                className={`notif-segmented-btn${studentScope === 'batches' ? ' is-active' : ''}`}
                onClick={() => setStudentScope('batches')}
              >
                <Check size={13} aria-hidden="true" />
                My batch students
              </button>
            </div>
            {studentScope === 'batches' && (
              <div className="notif-scope-batches">
                {teacherBatches.length === 0 ? (
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted, #64748b)' }}>
                    No assigned batches found.
                  </span>
                ) : (
                  <div className="notif-batch-grid">
                    {teacherBatches.map((b) => {
                      const active = selectedBatchIds.includes(b.id);
                      const batchLevel = Array.isArray(b.enabled_levels) && b.enabled_levels.length > 0
                        ? b.enabled_levels.join('/')
                        : b.level;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          aria-pressed={active}
                          className={`notif-batch-card${active ? ' is-active' : ''}`}
                          onClick={() =>
                            setSelectedBatchIds((prev) =>
                              prev.includes(b.id) ? prev.filter((id) => id !== b.id) : [...prev, b.id]
                            )
                          }
                        >
                          <span className="notif-batch-card-left">
                            <span className="notif-batch-check" aria-hidden="true">
                              {active && <Check size={11} strokeWidth={3} />}
                            </span>
                            <span className="notif-batch-name">{b.name}</span>
                          </span>
                          <span className="notif-batch-meta">
                            {batchLevel && <span className="notif-batch-level">{batchLevel}</span>}
                            {typeof b.student_count === 'number' && (
                              <span>{b.student_count}</span>
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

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
