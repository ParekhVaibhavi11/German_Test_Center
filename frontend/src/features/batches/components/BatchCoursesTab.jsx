import React, { useEffect, useState } from 'react';
import { Check, Layers } from 'lucide-react';
import { batchesApi } from '../../../pages/batches/api/batchesApi.js';

export default function BatchCoursesTab({ batch, courseLevels = [], onBatchUpdated }) {
  const [selected, setSelected] = useState(batch.enabled_levels || []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    setSelected(batch.enabled_levels || []);
  }, [batch.enabled_levels]);

  const allLevels = [...new Set([...courseLevels, ...(batch.enabled_levels || [])])].sort();

  const toggle = (lvl) => {
    setSavedMsg('');
    setError('');
    setSelected((prev) => (prev.includes(lvl) ? prev.filter((x) => x !== lvl) : [...prev, lvl]));
  };

  const handleSave = async () => {
    if (selected.length === 0) {
      setError('At least one course level must be enabled.');
      return;
    }
    setSaving(true);
    setError('');
    setSavedMsg('');
    try {
      const res = await batchesApi.updateCourses(batch.id, selected);
      onBatchUpdated(res.batch);
      setSavedMsg('Enabled course levels updated.');
    } catch (err) {
      setError(err.message || 'Failed to update course levels');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="manage-modal-section">
      <div className="manage-modal-section-title">Enabled Course Levels (Dynamic Catalog)</div>
      <p style={{ margin: '0 0 14px 0', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
        Select one or more course levels from the dynamic catalog for <strong>{batch.name}</strong>. Members can only be assigned to enabled levels.
      </p>

      {error && <div className="portal-alert-error" style={{ marginBottom: 12 }}>{error}</div>}
      {savedMsg && <div className="portal-alert-success" style={{ marginBottom: 12 }}>{savedMsg}</div>}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 18 }}>
        {allLevels.map((lvl) => {
          const active = selected.includes(lvl);
          const memberCount = (batch.members || []).filter((m) => (m.assigned_levels || []).includes(lvl)).length;
          return (
            <button
              key={lvl}
              type="button"
              onClick={() => toggle(lvl)}
              className={`portal-chip ${active ? 'active' : ''}`}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 14px' }}
            >
              <Layers size={14} />
              <span>{lvl}</span>
              {active && <Check size={14} />}
              <span style={{ fontSize: '0.74rem', opacity: 0.8 }}>({memberCount} members)</span>
            </button>
          );
        })}
      </div>

      <button type="button" className="portal-btn-primary" onClick={handleSave} disabled={saving}>
        {saving ? 'Saving...' : 'Save Course Levels'}
      </button>
    </div>
  );
}
