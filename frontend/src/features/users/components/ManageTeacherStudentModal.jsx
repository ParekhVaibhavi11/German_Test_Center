import React, { useEffect, useRef, useState } from 'react';
import { UserCog, X } from 'lucide-react';
import { apiRequest } from '../../../shared/api/client.js';

export default function ManageTeacherStudentModal({
  student,
  batches = [],
  onClose,
  onSuccess,
}) {
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const bodyRef = useRef(null);

  useEffect(() => {
    if (!student) {
      setForm(null);
      setErrors({});
      return;
    }
    setErrors({});
    setForm({
      id: student.id,
      name: student.name || '',
      username: student.username || '',
      email: student.email || '',
      mobile: student.mobile || '',
      qualification: student.qualification || '',
      address: student.address || '',
      courseLevel: student.course_level || '',
      status: student.status || 'approved',
      batchIds: (student.batches || []).map((b) => Number(b.id)),
    });
  }, [student]);

  if (!student || !form) return null;

  const validate = () => {
    const errs = {};
    if (form.name.trim().length < 2) {
      errs.name = 'Full name must be at least 2 characters.';
    }
    if (!/^[a-zA-Z0-9._-]{2,}$/.test(form.username.trim())) {
      errs.username = 'Username must be 2+ chars (letters, numbers, ., _, -).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errs.email = 'Enter a valid email address.';
    }
    if (form.mobile.trim() && !/^\d{10}$/.test(form.mobile.trim())) {
      errs.mobile = 'Mobile number must be exactly 10 digits.';
    }
    if (form.batchIds.length === 0) {
      errs.batchIds = 'Select at least one assigned batch.';
    }
    return errs;
  };

  const toggleBatch = (batchId) => {
    const id = Number(batchId);
    setForm((prev) => {
      const exists = prev.batchIds.includes(id);
      return {
        ...prev,
        batchIds: exists ? prev.batchIds.filter((b) => b !== id) : [...prev.batchIds, id],
      };
    });
    setErrors((p) => ({ ...p, batchIds: '', _form: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors({ ...errs, _form: Object.values(errs)[0] });
      bodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setSaving(true);
    setErrors({});
    try {
      await apiRequest(`/teacher/students/${form.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: form.name.trim(),
          username: form.username.trim().toLowerCase(),
          email: form.email.trim().toLowerCase(),
          mobile: form.mobile.trim(),
          qualification: form.qualification.trim(),
          address: form.address.trim(),
          courseLevel: form.courseLevel || null,
          status: form.status,
          batchIds: form.batchIds,
        }),
      });
      onSuccess?.();
      onClose?.();
    } catch (err) {
      setErrors({ _form: err.message || 'Failed to save changes.' });
      bodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="portal-modal-backdrop" onClick={() => !saving && onClose?.()}>
      <div className="portal-modal manage-modal" onClick={(e) => e.stopPropagation()}>
        <div className="manage-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: 'var(--bg-subtle)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--accent-blue)',
              }}
            >
              <UserCog size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>Manage student</h3>
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {student.name || student.username} · @{student.username || 'student'}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="portal-icon-btn"
            onClick={() => !saving && onClose?.()}
            aria-label="Close modal"
            disabled={saving}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="manage-modal-form" noValidate>
          <div className="manage-modal-body" ref={bodyRef}>
            {errors._form && <div className="portal-alert-error">{errors._form}</div>}

            <div className="manage-modal-section">
              <div className="manage-modal-section-title">Identity &amp; Contact</div>
              <div className="manage-modal-grid">
                <div className="auth-field">
                  <label>Full Name *</label>
                  <input
                    className="auth-input"
                    value={form.name}
                    onChange={(e) => {
                      setForm({ ...form, name: e.target.value });
                      setErrors((p) => ({ ...p, name: '', _form: '' }));
                    }}
                  />
                  {errors.name && (
                    <div style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: 4 }}>
                      {errors.name}
                    </div>
                  )}
                </div>
                <div className="auth-field">
                  <label>Username *</label>
                  <input
                    className="auth-input"
                    value={form.username}
                    onChange={(e) => {
                      setForm({ ...form, username: e.target.value });
                      setErrors((p) => ({ ...p, username: '', _form: '' }));
                    }}
                  />
                  {errors.username && (
                    <div style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: 4 }}>
                      {errors.username}
                    </div>
                  )}
                </div>
                <div className="auth-field">
                  <label>Email *</label>
                  <input
                    className="auth-input"
                    type="email"
                    value={form.email}
                    onChange={(e) => {
                      setForm({ ...form, email: e.target.value });
                      setErrors((p) => ({ ...p, email: '', _form: '' }));
                    }}
                  />
                  {errors.email && (
                    <div style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: 4 }}>
                      {errors.email}
                    </div>
                  )}
                </div>
                <div className="auth-field">
                  <label>Mobile Number (10 digits)</label>
                  <input
                    className="auth-input"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="e.g. 9876543210"
                    value={form.mobile}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setForm({ ...form, mobile: digits });
                      setErrors((p) => ({ ...p, mobile: '', _form: '' }));
                    }}
                  />
                  {errors.mobile && (
                    <div style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: 4 }}>
                      {errors.mobile}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="manage-modal-section">
              <div className="manage-modal-section-title">Course &amp; Status</div>
              <div className="manage-modal-grid">
                <div className="auth-field">
                  <label>Student Course</label>
                  <select
                    className="auth-input"
                    value={form.courseLevel}
                    onChange={(e) => setForm({ ...form, courseLevel: e.target.value })}
                  >
                    <option value="">Use Batch Level</option>
                    <option value="A1">A1</option>
                    <option value="A2">A2</option>
                    <option value="B1">B1</option>
                  </select>
                </div>
                <div className="auth-field">
                  <label>Status</label>
                  <select
                    className="auth-input"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                  >
                    <option value="approved">Active</option>
                    <option value="pending">Pending</option>
                    <option value="rejected">Inactive</option>
                  </select>
                </div>
                <div className="auth-field">
                  <label>Qualification</label>
                  <input
                    className="auth-input"
                    value={form.qualification}
                    onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                  />
                </div>
                <div className="auth-field">
                  <label>Address</label>
                  <input
                    className="auth-input"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <div className="manage-modal-section">
              <div className="manage-modal-section-title">Assigned Batches</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {batches.map((b) => {
                  const checked = form.batchIds.includes(Number(b.id));
                  return (
                    <label
                      key={b.id}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '6px 10px',
                        borderRadius: 8,
                        border: `1px solid ${checked ? 'var(--accent-blue)' : 'var(--border-subtle)'}`,
                        background: checked ? 'rgba(37, 99, 235, 0.06)' : 'transparent',
                        fontSize: '0.84rem',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleBatch(b.id)}
                      />
                      <span>{b.name}</span>
                    </label>
                  );
                })}
              </div>
              {errors.batchIds && (
                <div style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: 6 }}>
                  {errors.batchIds}
                </div>
              )}
            </div>
          </div>

          <div className="manage-modal-footer">
            <button
              type="button"
              className="portal-btn-outline"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button type="submit" className="portal-btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
