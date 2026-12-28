import React, { useState } from 'react';
import { CalendarClock, Plus, Trash2 } from 'lucide-react';
import { batchesApi } from '../../../pages/batches/api/batchesApi.js';
import { scheduleSlotSchema } from '../schemas/batch.schema.js';
import ConflictResolutionModal from './ConflictResolutionModal.jsx';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function BatchScheduleTab({ batch, onBatchUpdated }) {
  const [level, setLevel] = useState(batch.enabled_levels?.[0] || '');
  const [daysOfWeek, setDaysOfWeek] = useState(['Mon', 'Wed', 'Fri']);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('11:00');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [conflictState, setConflictState] = useState(null);

  const toggleDay = (day) => {
    setDaysOfWeek((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]));
  };

  const handleAddSlot = async (e) => {
    e.preventDefault();
    setError('');
    const parsed = scheduleSlotSchema.safeParse({
      level: level || batch.enabled_levels?.[0] || '',
      daysOfWeek,
      startTime,
      endTime,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Invalid schedule slot');
      return;
    }

    setSaving(true);
    try {
      const res = await batchesApi.addSchedule(batch.id, parsed.data);
      onBatchUpdated(res.batch);
    } catch (err) {
      if (err.status === 409 && err.data?.details?.code === 'SCHEDULE_CONFLICT') {
        setConflictState({
          ...err.data.details,
          message: err.message,
          pendingSlot: parsed.data,
        });
      } else {
        setError(err.message || 'Failed to add schedule slot');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSlot = async (scheduleId) => {
    setError('');
    try {
      const res = await batchesApi.deleteSchedule(batch.id, scheduleId);
      onBatchUpdated(res.batch);
    } catch (err) {
      setError(err.message || 'Failed to delete schedule slot');
    }
  };

  const schedules = batch.schedules || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <form onSubmit={handleAddSlot} className="manage-modal-section">
        <div className="manage-modal-section-title">Add Course-Level Schedule Slot</div>
        {error && <div className="portal-alert-error" style={{ marginBottom: 12 }}>{error}</div>}

        <div className="manage-modal-grid">
          <div className="auth-field">
            <label>Course Level *</label>
            <select
              className="auth-input"
              value={level || batch.enabled_levels?.[0] || ''}
              onChange={(e) => setLevel(e.target.value)}
            >
              {(batch.enabled_levels || []).map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>
          <div className="auth-field">
            <label>Days of Week *</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
              {DAYS.map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`portal-chip ${daysOfWeek.includes(d) ? 'active' : ''}`}
                  style={{ padding: '5px 10px', fontSize: '0.76rem' }}
                  onClick={() => toggleDay(d)}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
          <div className="auth-field">
            <label>Start Time *</label>
            <input
              type="time"
              className="auth-input"
              required
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
            />
          </div>
          <div className="auth-field">
            <label>End Time *</label>
            <input
              type="time"
              className="auth-input"
              required
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
            />
          </div>
        </div>

        <div style={{ marginTop: 14 }}>
          <button type="submit" className="portal-btn-primary" disabled={saving}>
            <Plus size={14} />
            {saving ? 'Adding...' : 'Add Schedule Slot'}
          </button>
        </div>
      </form>

      <div className="portal-table-wrap">
        <table className="portal-table">
          <thead>
            <tr>
              <th>Course Level</th>
              <th>Days</th>
              <th>Time</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {schedules.length === 0 ? (
              <tr>
                <td colSpan={4} style={{ textAlign: 'center', padding: 28, color: 'var(--text-muted)' }}>
                  No schedule slots defined yet.
                </td>
              </tr>
            ) : (
              schedules.map((s) => (
                <tr key={s.id}>
                  <td>
                    <span className="portal-badge indigo">{s.level}</span>
                  </td>
                  <td>{(s.days_of_week || []).join(', ')}</td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                      <CalendarClock size={14} color="var(--color-accent, #4338ca)" />
                      {s.start_time} – {s.end_time}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      type="button"
                      className="portal-btn-outline"
                      style={{ padding: '5px 10px', fontSize: '0.78rem', color: '#dc2626' }}
                      onClick={() => handleDeleteSlot(s.id)}
                    >
                      <Trash2 size={13} />
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ConflictResolutionModal
        conflictState={conflictState}
        onClose={() => setConflictState(null)}
        onOverride={async (reason) => {
          const res = await batchesApi.addSchedule(batch.id, {
            ...conflictState.pendingSlot,
            overrideConflict: true,
            reason,
          });
          onBatchUpdated(res.batch);
          setConflictState(null);
        }}
      />
    </div>
  );
}
