import React, { useEffect, useState } from 'react';
import { AlertTriangle, CalendarClock, Check, Layers, X } from 'lucide-react';
import { batchFormSchema } from '../schemas/batch.schema.js';

const ALL_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const PRESETS = [
  { label: 'Mon–Fri', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] },
  { label: 'Mon–Sat', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] },
  { label: 'Weekend', days: ['Sat', 'Sun'] },
];

function formatTime12h(hhmm) {
  if (!hhmm || !hhmm.includes(':')) return '';
  const [hStr, mStr] = hhmm.split(':');
  let h = Number(hStr);
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${String(h).padStart(2, '0')}:${mStr} ${ampm}`;
}

function to24h(timeStr) {
  const m = String(timeStr || '').trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!m) return '';
  let h = Number(m[1]);
  const min = m[2];
  const mer = m[3]?.toUpperCase();
  if (mer === 'PM' && h < 12) h += 12;
  if (mer === 'AM' && h === 12) h = 0;
  return `${String(h).padStart(2, '0')}:${min}`;
}

function formatDaysLabel(days) {
  if (!days.length) return '';
  if (days.join(',') === 'Mon,Tue,Wed,Thu,Fri') return 'Mon–Fri';
  if (days.join(',') === 'Mon,Tue,Wed,Thu,Fri,Sat') return 'Mon–Sat';
  if (days.join(',') === 'Sat,Sun') return 'Weekend (Sat–Sun)';
  return days.join(', ');
}

function parseInitialTiming(initialBatch) {
  const slot = initialBatch?.schedules?.[0];
  if (slot) {
    return {
      days: slot.days_of_week || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      startTime: String(slot.start_time || '').slice(0, 5),
      endTime: String(slot.end_time || '').slice(0, 5),
    };
  }
  const raw = String(initialBatch?.timing || '');
  let days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  if (/weekend|sat.*sun/i.test(raw)) days = ['Sat', 'Sun'];
  else if (/mon.*sat/i.test(raw)) days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  else {
    const matchedDays = ALL_DAYS.filter((d) => new RegExp(`\\b${d}\\b`, 'i').test(raw));
    if (matchedDays.length > 0) days = matchedDays;
  }

  const timeMatches = raw.match(/\d{1,2}:\d{2}\s*(?:AM|PM)?/gi) || [];
  return {
    days,
    startTime: timeMatches[0] ? to24h(timeMatches[0]) : '09:00',
    endTime: timeMatches[1] ? to24h(timeMatches[1]) : '11:00',
  };
}

export default function BatchFormModal({
  open,
  mode = 'create',
  initialBatch = null,
  branches = [],
  courseLevels = [],
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState({
    name: '',
    branchId: '',
    levels: [],
    capacity: '',
    description: '',
  });
  const [days, setDays] = useState(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('11:00');
  const [isActive, setIsActive] = useState(true);
  const [confirmDeactivatePayload, setConfirmDeactivatePayload] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const defaultBr = branches.find((b) => b.code === 'NDD' || b.name.toLowerCase() === 'nadiad') || branches[0];
    if (mode === 'edit' && initialBatch) {
      setForm({
        name: initialBatch.name || '',
        branchId: initialBatch.branch_id ? String(initialBatch.branch_id) : String(defaultBr?.id || ''),
        levels:
          Array.isArray(initialBatch.enabled_levels) && initialBatch.enabled_levels.length > 0
            ? initialBatch.enabled_levels
            : initialBatch.level
              ? [initialBatch.level]
              : [],
        capacity: initialBatch.capacity ? String(initialBatch.capacity) : '',
        description: initialBatch.description || '',
      });
      const parsedTiming = parseInitialTiming(initialBatch);
      setDays(parsedTiming.days);
      setStartTime(parsedTiming.startTime || '09:00');
      setEndTime(parsedTiming.endTime || '11:00');
      setIsActive(initialBatch.is_active !== false && initialBatch.status !== 'archived');
    } else {
      setForm({
        name: '',
        branchId: String(defaultBr?.id || ''),
        levels: courseLevels.length > 0 ? [courseLevels[0]] : [],
        capacity: '',
        description: '',
      });
      setDays(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
      setStartTime('09:00');
      setEndTime('11:00');
      setIsActive(true);
    }
    setConfirmDeactivatePayload(null);
    setError('');
  }, [open, mode, initialBatch, branches, courseLevels]);

  if (!open) return null;

  const toggleLevel = (lvl) => {
    setForm((prev) => {
      const exists = prev.levels.includes(lvl);
      return {
        ...prev,
        levels: exists ? prev.levels.filter((x) => x !== lvl) : [...prev.levels, lvl],
      };
    });
  };

  const toggleDay = (d) => {
    setDays((prev) => {
      const next = prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d];
      return ALL_DAYS.filter((item) => next.includes(item));
    });
  };

  const timingPreview =
    days.length > 0 && startTime && endTime
      ? `${formatDaysLabel(days)} · ${formatTime12h(startTime)} – ${formatTime12h(endTime)}`
      : days.length > 0
        ? formatDaysLabel(days)
        : '';

  const submitBatchPayload = async (payload) => {
    setSaving(true);
    try {
      await onSubmit(payload);
    } catch (err) {
      setError(err.message || 'Failed to save batch');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (startTime && endTime && endTime <= startTime) {
      setError('End time must be after start time.');
      return;
    }

    const parsed = batchFormSchema.safeParse({
      ...form,
      timing: timingPreview,
      capacity: form.capacity === '' ? null : Number(form.capacity),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please check all required fields');
      return;
    }

    const payload = {
      name: parsed.data.name,
      branchId: parsed.data.branchId,
      levels: parsed.data.levels,
      capacity: parsed.data.capacity || null,
      timing: timingPreview,
      description: parsed.data.description,
      schedule:
        days.length > 0 && startTime && endTime
          ? { daysOfWeek: days, startTime, endTime }
          : undefined,
      ...(mode === 'edit'
        ? {
            is_active: isActive,
            status: isActive ? 'active' : 'archived',
          }
        : {}),
    };

    const wasActive =
      initialBatch?.is_active !== false && initialBatch?.status !== 'archived';
    const studentCount = Number(initialBatch?.student_count || 0);
    if (mode === 'edit' && wasActive && !isActive && studentCount > 0) {
      setConfirmDeactivatePayload(payload);
      return;
    }

    await submitBatchPayload(payload);
  };

  return (
    <div className="portal-modal-backdrop" onClick={() => !saving && onClose()}>
      <div className="portal-modal manage-modal" style={{ maxWidth: 620 }} onClick={(e) => e.stopPropagation()}>
        <div className="manage-modal-header">
          <div className="manage-modal-user">
            <div className="manage-modal-avatar">
              <Layers size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.06rem', color: 'var(--text-primary)' }}>
                {mode === 'edit' ? `Edit Batch — ${initialBatch?.name}` : 'Create New Batch'}
              </h3>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                Configure branch, enabled course levels, capacity, days, and batch timing
              </div>
            </div>
          </div>
          <button
            type="button"
            className="manage-modal-close"
            onClick={onClose}
            disabled={saving}
            aria-label="Close modal"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="manage-modal-form">
          <div className="manage-modal-body">
            {error && <div className="portal-alert-error">{error}</div>}

            <div className="manage-modal-grid">
              <div className="auth-field manage-modal-full">
                <label>Batch Name *</label>
                <input
                  className="portal-input"
                  style={{ width: '100%' }}
                  required
                  placeholder="e.g. Morning Intensive 2026"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>

              <div className="auth-field">
                <label>Branch *</label>
                <select
                  className="portal-select"
                  style={{ width: '100%' }}
                  required
                  value={form.branchId}
                  onChange={(e) => setForm({ ...form, branchId: e.target.value })}
                >
                  <option value="">Select branch...</option>
                  {branches.map((br) => (
                    <option key={br.id} value={br.id}>
                      {br.name} ({br.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="auth-field">
                <label>Student Capacity (Optional)</label>
                <input
                  className="portal-input"
                  style={{ width: '100%' }}
                  type="number"
                  min={1}
                  placeholder="e.g. 30 (leave blank for unlimited)"
                  value={form.capacity}
                  onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                />
              </div>

              <div className="auth-field manage-modal-full">
                <label>Enabled Course Levels *</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                  {courseLevels.map((lvl) => {
                    const active = form.levels.includes(lvl);
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => toggleLevel(lvl)}
                        className={`portal-chip ${active ? 'active' : ''}`}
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

            {/* Timing Set Bar */}
            <div className="manage-modal-section" style={{ background: 'var(--bg-subtle)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                <span className="manage-modal-section-title" style={{ marginBottom: 0, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <CalendarClock size={14} color="var(--color-accent, #4338ca)" />
                  Batch Days &amp; Timing
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  {PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      className="portal-btn-outline"
                      style={{ padding: '3px 8px', fontSize: '0.72rem' }}
                      onClick={() => setDays(p.days)}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                {ALL_DAYS.map((d) => {
                  const active = days.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => toggleDay(d)}
                      className={`portal-chip ${active ? 'active' : ''}`}
                      style={{ padding: '5px 11px', fontSize: '0.78rem' }}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>

              <div className="manage-modal-grid">
                <div className="auth-field">
                  <label>Start Time</label>
                  <input
                    type="time"
                    className="portal-input"
                    style={{ width: '100%' }}
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                  />
                </div>
                <div className="auth-field">
                  <label>End Time</label>
                  <input
                    type="time"
                    className="portal-input"
                    style={{ width: '100%' }}
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                  />
                </div>
              </div>

              {timingPreview && (
                <div style={{ marginTop: 10, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  <strong>Preview:</strong> {timingPreview}
                </div>
              )}
            </div>

            <div className="auth-field" style={{ marginBottom: 0 }}>
              <label>Description</label>
              <textarea
                className="portal-input"
                style={{ width: '100%', minHeight: 68 }}
                rows={2}
                placeholder="Optional notes about this batch"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            {mode === 'edit' && (
              <div className="manage-modal-section" style={{ background: 'var(--bg-subtle)' }}>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    style={{ marginTop: 3, width: 16, height: 16, accentColor: 'var(--color-accent, #4338ca)' }}
                  />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                      Batch is active
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                      Uncheck to mark this batch as inactive. Inactive batches automatically mark their enrolled students as inactive unless moved first.
                    </div>
                  </div>
                </label>
              </div>
            )}
          </div>

          <div className="manage-modal-footer">
            <button type="button" className="portal-btn-outline" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="portal-btn-primary" disabled={saving}>
              {saving ? 'Saving...' : mode === 'edit' ? 'Save Changes' : 'Create Batch'}
            </button>
          </div>
        </form>
      </div>

      {confirmDeactivatePayload && (
        <div
          className="portal-modal-backdrop"
          style={{ zIndex: 1100 }}
          onClick={() => !saving && setConfirmDeactivatePayload(null)}
        >
          <div
            className="portal-modal manage-modal"
            style={{ maxWidth: 460 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="manage-modal-header">
              <div className="manage-modal-user">
                <div
                  className="manage-modal-avatar"
                  style={{ background: 'rgba(185, 28, 28, 0.12)', color: '#b91c1c' }}
                >
                  <AlertTriangle size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1rem', color: 'var(--text-primary)' }}>
                    Move students before making batch inactive?
                  </h3>
                </div>
              </div>
            </div>
            <div className="manage-modal-body" style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              <p style={{ margin: 0 }}>
                This batch currently has{' '}
                <strong style={{ color: 'var(--text-primary)' }}>
                  {Number(initialBatch?.student_count || 0)}
                </strong>{' '}
                {Number(initialBatch?.student_count || 0) === 1 ? 'student' : 'students'}.
              </p>
              <p style={{ margin: '10px 0 0' }}>
                Please move all students from this batch to another batch before making it inactive — otherwise, all students in this batch will automatically become inactive.
              </p>
            </div>
            <div className="manage-modal-footer">
              <button
                type="button"
                className="portal-btn-outline"
                disabled={saving}
                onClick={() => setConfirmDeactivatePayload(null)}
              >
                Cancel (Move students first)
              </button>
              <button
                type="button"
                className="portal-btn-primary"
                style={{ background: '#b91c1c' }}
                disabled={saving}
                onClick={async () => {
                  const payload = confirmDeactivatePayload;
                  setConfirmDeactivatePayload(null);
                  await submitBatchPayload(payload);
                }}
              >
                {saving ? 'Saving...' : 'Make batch & students inactive'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
