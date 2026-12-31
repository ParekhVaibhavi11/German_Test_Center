import * as usersApi from '../api/usersApi.js';
import React, { useEffect, useRef, useState } from 'react';
import { UserPlus } from 'lucide-react';

const EMPTY_LIST = [];

const EMPTY_FORM = {
  username: '',
  name: '',
  email: '',
  mobile: '',
  qualification: '',
  password: '',
  role: 'student',
  courseLevel: 'A1',
  branchId: '',
  batchId: '',
};

export default function CreateUserModal({
  isOpen,
  mode = 'admin',
  branches = EMPTY_LIST,
  batches = EMPTY_LIST,
  defaultBranchId = '',
  defaultBatchId = '',
  onClose,
  onSuccess,
}) {
  const isTeacher = mode === 'teacher';
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    const justOpened = isOpen && !wasOpenRef.current;
    wasOpenRef.current = isOpen;
    if (!justOpened) return;

    setErrors({});
    setForm({
      ...EMPTY_FORM,
      role: 'student',
      branchId: defaultBranchId || String(branches[0]?.id || ''),
      batchId: defaultBatchId || String(batches[0]?.id || ''),
    });
  }, [isOpen, defaultBranchId, defaultBatchId, branches, batches]);

  useEffect(() => {
    if (!isOpen) return;
    const fallbackBranchId = defaultBranchId || String(branches[0]?.id || '');
    const fallbackBatchId = defaultBatchId || String(batches[0]?.id || '');
    setForm((prev) => {
      const nextBranchId = prev.branchId || fallbackBranchId;
      const nextBatchId = prev.batchId || fallbackBatchId;
      if (nextBranchId === prev.branchId && nextBatchId === prev.batchId) {
        return prev;
      }
      return { ...prev, branchId: nextBranchId, batchId: nextBatchId };
    });
  }, [isOpen, defaultBranchId, defaultBatchId, branches, batches]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if ((form.name || '').trim().length < 2) {
      errs.name = 'Full name must be at least 2 characters.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((form.email || '').trim())) {
      errs.email = 'Valid email is required.';
    }
    if (form.username && !/^[a-zA-Z0-9._-]{2,}$/.test(form.username.trim())) {
      errs.username = 'Username must be 2+ chars (letters, numbers, ., _, -).';
    }
    if (form.mobile && !/^\d{10}$/.test(form.mobile.trim())) {
      errs.mobile = 'Mobile number must be exactly 10 digits.';
    }
    if (!form.password || form.password.length < 8) {
      errs.password = 'Password must be at least 8 characters.';
    }
    if (isTeacher && !form.batchId) {
      errs.batchId = 'Please select an assigned batch.';
    }
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setSubmitting(true);
    try {
      const payload = isTeacher
        ? {
            name: form.name,
            email: form.email,
            username: form.username,
            mobile: form.mobile,
            qualification: form.qualification,
            password: form.password,
            courseLevel: form.courseLevel,
            batchId: Number(form.batchId),
          }
        : {
            username: form.username,
            name: form.name,
            email: form.email,
            mobile: form.mobile,
            qualification: form.qualification,
            password: form.password,
            role: form.role,
            courseLevel: form.courseLevel,
            branchId: form.branchId ? Number(form.branchId) : undefined,
          };

      await (isTeacher ? usersApi.createStudent : usersApi.createUser)(payload);
      setErrors({});
      setForm(EMPTY_FORM);
      onSuccess?.();
      onClose?.();
    } catch (err) {
      setErrors({ _form: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="portal-modal-backdrop" onClick={onClose}>
      <div className="portal-modal cu-modal" onClick={(e) => e.stopPropagation()}>
        <div className="cu-modal-header">
          <h3 className="cu-modal-title">{isTeacher ? 'Create student' : 'Create user'}</h3>
          <button type="button" className="cu-modal-close" onClick={onClose}>
            Close
          </button>
        </div>

        <form onSubmit={handleSubmit} className="cu-modal-form" autoComplete="off">
          <div className="cu-modal-body">
            {errors._form && <div className="portal-alert-error">{errors._form}</div>}

            <div className="cu-summary-card">
              <div className="cu-summary-left">
                <div className="cu-summary-avatar">
                  {(form.name || '').trim() ? (
                    (form.name || '')
                      .trim()
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((part) => part[0]?.toUpperCase() || '')
                      .join('')
                  ) : (
                    <UserPlus size={18} />
                  )}
                </div>
                <div className="cu-summary-info">
                  <div className="cu-summary-name">{(form.name || '').trim() || 'New user'}</div>
                  <div className="cu-summary-sub">
                    {form.username || form.email
                      ? `@${(form.username || form.email.split('@')[0] || 'username').trim()}${form.email ? ` · ${form.email.trim()}` : ''}`
                      : 'Account is created as Approved & Verified immediately'}
                  </div>
                </div>
              </div>
              <div className="cu-summary-badges">
                <span className="cu-pill cu-pill--role">{isTeacher ? 'student' : form.role}</span>
                <span className="cu-pill cu-pill--status">Approved</span>
              </div>
            </div>

            <div className="cu-section">
              <div className="cu-section-title">Personal Details</div>
              <div className="cu-grid">
                <div className="cu-field">
                  <label className="cu-label is-required">Full name</label>
                  <input
                    className="cu-input"
                    name="create-user-name"
                    autoComplete="off"
                    required
                    placeholder="e.g. Aarav Patel"
                    value={form.name}
                    onChange={(e) => {
                      setForm({ ...form, name: e.target.value });
                      setErrors((p) => ({ ...p, name: '', _form: '' }));
                    }}
                  />
                  {errors.name && <div className="cu-error">{errors.name}</div>}
                </div>
                <div className="cu-field">
                  <label className="cu-label">Mobile</label>
                  <input
                    className="cu-input"
                    name="create-user-mobile"
                    autoComplete="off"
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
                  {errors.mobile && <div className="cu-error">{errors.mobile}</div>}
                </div>
                <div className="cu-field">
                  <label className="cu-label">Username</label>
                  <input
                    className="cu-input"
                    name="create-user-username"
                    autoComplete="off"
                    placeholder="Auto-generated from email if blank"
                    value={form.username}
                    onChange={(e) => {
                      setForm({ ...form, username: e.target.value });
                      setErrors((p) => ({ ...p, username: '', _form: '' }));
                    }}
                  />
                  {errors.username && <div className="cu-error">{errors.username}</div>}
                </div>
                <div className="cu-field">
                  <label className="cu-label is-required">Email</label>
                  <input
                    className="cu-input"
                    type="email"
                    name="create-user-email"
                    autoComplete="off"
                    required
                    placeholder="user@example.com"
                    value={form.email}
                    onChange={(e) => {
                      setForm({ ...form, email: e.target.value });
                      setErrors((p) => ({ ...p, email: '', _form: '' }));
                    }}
                  />
                  {errors.email && <div className="cu-error">{errors.email}</div>}
                </div>
              </div>
            </div>

            <div className="cu-section">
              <div className="cu-section-title">Account &amp; Access</div>
              <div className="cu-grid cu-grid--3">
                {!isTeacher && (
                  <>
                    <div className="cu-field">
                      <label className="cu-label is-required">Role</label>
                      <select
                        className="cu-input"
                        value={form.role}
                        onChange={(e) => setForm({ ...form, role: e.target.value })}
                      >
                        <option value="student">Student</option>
                        <option value="teacher">Teacher</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>
                    <div className="cu-field">
                      <label className="cu-label">Branch</label>
                      <select
                        className="cu-input"
                        value={form.branchId}
                        onChange={(e) => setForm({ ...form, branchId: e.target.value })}
                      >
                        {branches.map((br) => (
                          <option key={br.id} value={br.id}>
                            {br.name} ({br.code})
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}
                {isTeacher && (
                  <div className="cu-field">
                    <label className="cu-label is-required">Assigned batch</label>
                    <select
                      className="cu-input"
                      required
                      value={form.batchId}
                      onChange={(e) => {
                        setForm({ ...form, batchId: e.target.value });
                        setErrors((p) => ({ ...p, batchId: '', _form: '' }));
                      }}
                    >
                      <option value="">Select batch</option>
                      {batches.map((b) => (
                        <option key={b.id} value={String(b.id)}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                    {errors.batchId && <div className="cu-error">{errors.batchId}</div>}
                  </div>
                )}
                {(isTeacher || form.role === 'student') && (
                  <div className="cu-field">
                    <label className="cu-label">Student course</label>
                    <select
                      className="cu-input"
                      value={form.courseLevel}
                      onChange={(e) => setForm({ ...form, courseLevel: e.target.value })}
                    >
                      <option value="">Use Batch Level</option>
                      <option value="A1">A1</option>
                      <option value="A2">A2</option>
                      <option value="B1">B1</option>
                    </select>
                  </div>
                )}
                <div className="cu-field">
                  <label className="cu-label">Qualification</label>
                  <input
                    className="cu-input"
                    name="create-user-qualification"
                    autoComplete="off"
                    placeholder="e.g. MA German / Graduate"
                    value={form.qualification}
                    onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                  />
                </div>
                <div className="cu-field cu-field-span-2">
                  <label className="cu-label is-required">Password (min 8 chars)</label>
                  <input
                    className="cu-input"
                    type="password"
                    name="create-user-password"
                    autoComplete="new-password"
                    required
                    placeholder="Minimum 8 characters"
                    value={form.password}
                    onChange={(e) => {
                      setForm({ ...form, password: e.target.value });
                      setErrors((p) => ({ ...p, password: '', _form: '' }));
                    }}
                  />
                  {errors.password && <div className="cu-error">{errors.password}</div>}
                </div>
              </div>
            </div>
          </div>

          <div className="cu-modal-footer">
            <button type="button" className="cu-btn-cancel" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="cu-btn-submit" disabled={submitting}>
              {submitting ? 'Creating…' : isTeacher ? 'Create student' : 'Create user'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
