import React, { useEffect, useState } from 'react';
import { Check, Layers, X } from 'lucide-react';
import { batchFormSchema } from '../schemas/batch.schema.js';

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
    timing: '',
    description: '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (mode === 'edit' && initialBatch) {
      setForm({
        name: initialBatch.name || '',
        branchId: initialBatch.branch_id ? String(initialBatch.branch_id) : String(branches[0]?.id || ''),
        levels:
          Array.isArray(initialBatch.enabled_levels) && initialBatch.enabled_levels.length > 0
            ? initialBatch.enabled_levels
            : initialBatch.level
              ? [initialBatch.level]
              : [],
        capacity: initialBatch.capacity ? String(initialBatch.capacity) : '',
        timing: initialBatch.timing || '',
        description: initialBatch.description || '',
      });
    } else {
      setForm({
        name: '',
        branchId: String(branches[0]?.id || ''),
        levels: courseLevels.length > 0 ? [courseLevels[0]] : [],
        capacity: '',
        timing: '',
        description: '',
      });
    }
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const parsed = batchFormSchema.safeParse({
      ...form,
      capacity: form.capacity === '' ? null : Number(form.capacity),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please check all required fields');
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        name: parsed.data.name,
        branchId: parsed.data.branchId,
        levels: parsed.data.levels,
        capacity: parsed.data.capacity || null,
        timing: parsed.data.timing,
        description: parsed.data.description,
      });
    } catch (err) {
      setError(err.message || 'Failed to save batch');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="portal-modal-backdrop" onClick={() => !saving && onClose()}>
      <div className="portal-modal manage-modal" style={{ maxWidth: 580 }} onClick={(e) => e.stopPropagation()}>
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
                Configure branch, enabled course levels, capacity, and schedule summary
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
                  className="auth-input"
                  required
                  placeholder="e.g. Morning Intensive 2026"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>

              <div className="auth-field">
                <label>Branch *</label>
                <select
                  className="auth-input"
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
                  className="auth-input"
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

              <div className="auth-field manage-modal-full">
                <label>Timing Summary</label>
                <input
                  className="auth-input"
                  placeholder="e.g. Mon–Fri, 09:00 AM – 11:00 AM"
                  value={form.timing}
                  onChange={(e) => setForm({ ...form, timing: e.target.value })}
                />
              </div>

              <div className="auth-field manage-modal-full">
                <label>Description</label>
                <textarea
                  className="auth-input"
                  rows={2}
                  placeholder="Optional notes about this batch"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
            </div>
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
    </div>
  );
}
