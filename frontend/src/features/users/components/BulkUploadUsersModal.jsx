import React, { useMemo, useState } from 'react';
import { CheckCircle2, Download, FileSpreadsheet, Info, Upload, X, XCircle } from 'lucide-react';
import { apiRequest } from '../../../shared/api/client.js';

export default function BulkUploadUsersModal({ open, branches = [], onClose, onImported }) {
  const [fileName, setFileName] = useState('');
  const [parsedRows, setParsedRows] = useState([]);
  const [parsing, setParsing] = useState(false);
  const [defaultBranchId, setDefaultBranchId] = useState(String(branches[0]?.id || ''));
  const [defaultCourseLevel, setDefaultCourseLevel] = useState('');
  const [defaultPassword, setDefaultPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const roleCounts = useMemo(() => {
    return parsedRows.reduce(
      (acc, r) => {
        if (r.role === 'teacher') acc.teacher += 1;
        else if (r.role === 'admin') acc.admin += 1;
        else acc.student += 1;
        return acc;
      },
      { student: 0, teacher: 0, admin: 0 }
    );
  }, [parsedRows]);

  if (!open) return null;

  const handleDownloadTemplate = () => {
    const csv = [
      'name,email,role,course_level,mobile,branch,qualification,username,password',
      'Aarav Patel,aarav.patel@example.com,student,A1,9876543210,Nadiad,B.Com,aarav.p,Welcome@123',
      'Diya Shah,diya.shah@example.com,student,A2,9876543211,Nadiad,BA,diya.s,Welcome@123',
      'Rohan Mehta,rohan.mehta@example.com,student,B1,9876543212,Nadiad,Graduate,,',
      'Meera Joshi,meera.joshi@example.com,teacher,,9876543213,Nadiad,MA German,meera.j,Teacher@123',
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bff-users-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = async (e) => {
    setError('');
    setResult(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['csv', 'xlsx', 'xls'].includes(ext)) {
      setError('Unsupported file type. Please upload a .csv, .xlsx, or .xls file.');
      return;
    }

    setParsing(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const data = await apiRequest('/admin/users/parse-file', {
        method: 'POST',
        body: formData,
      });
      setFileName(file.name);
      setParsedRows(data.users || []);
    } catch (err) {
      setError(err.message || 'Could not read the uploaded file.');
    } finally {
      setParsing(false);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    setError('');
    if (parsedRows.length === 0) {
      setError('Please select a CSV or Excel file with at least one user row.');
      return;
    }
    if (defaultPassword && defaultPassword.length < 8) {
      setError('Default password must be at least 8 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest('/admin/users/bulk', {
        method: 'POST',
        body: JSON.stringify({
          users: parsedRows,
          defaultBranchId: defaultBranchId ? Number(defaultBranchId) : null,
          defaultCourseLevel,
          defaultPassword,
        }),
      });
      setResult(res);
      if (res.created?.length > 0) {
        onImported?.();
      }
    } catch (err) {
      setError(err.message || 'Bulk upload failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (submitting || parsing) return;
    setFileName('');
    setParsedRows([]);
    setResult(null);
    setError('');
    setDefaultPassword('');
    onClose();
  };

  return (
    <div className="portal-modal-backdrop" onClick={handleClose}>
      <div className="portal-modal manage-modal" style={{ maxWidth: 740 }} onClick={(e) => e.stopPropagation()}>
        <div className="manage-modal-header">
          <div className="manage-modal-user">
            <div className="manage-modal-avatar">
              <FileSpreadsheet size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.06rem', color: 'var(--text-primary)' }}>
                Bulk Upload Users (CSV / Excel)
              </h3>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                Import Students, Teachers, and Admins together with automatic role &amp; course separation
              </div>
            </div>
          </div>
          <button type="button" className="manage-modal-close" onClick={handleClose} disabled={submitting} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        {result ? (
          <>
            <div className="manage-modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="manage-modal-section">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: '#16a34a', marginBottom: 8 }}>
                    <CheckCircle2 size={16} />
                    Created ({result.summary?.createdCount || 0})
                  </div>
                  <div style={{ maxHeight: 220, overflowY: 'auto' }}>
                    {(result.created || []).length === 0 ? (
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>None</div>
                    ) : (
                      result.created.map((u) => (
                        <div key={u.id} style={{ fontSize: '0.82rem', padding: '4px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                          <strong>{u.name}</strong> ({u.role}{u.course_level ? ` · ${u.course_level}` : ''}) — {u.email}
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="manage-modal-section">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: '#dc2626', marginBottom: 8 }}>
                    <XCircle size={16} />
                    Failed / Skipped ({result.summary?.failedCount || 0})
                  </div>
                  <div style={{ maxHeight: 220, overflowY: 'auto' }}>
                    {(result.failed || []).length === 0 ? (
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>None</div>
                    ) : (
                      result.failed.map((f, i) => (
                        <div key={`${f.row}-${i}`} style={{ fontSize: '0.82rem', padding: '4px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                          <strong>Row {f.row} ({f.email})</strong>: <span style={{ color: 'var(--text-secondary)' }}>{f.reason}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
            <div className="manage-modal-footer">
              <button type="button" className="portal-btn-primary" onClick={handleClose}>
                Done
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={handleUpload} className="manage-modal-form">
            <div className="manage-modal-body">
              {error && <div className="portal-alert-error">{error}</div>}

              {/* Instructions Box */}
              <div className="manage-modal-section" style={{ background: 'var(--bg-subtle)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 8, flexWrap: 'wrap' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                    <Info size={15} color="var(--color-accent, #4338ca)" />
                    File Format &amp; Column Instructions
                  </span>
                  <button
                    type="button"
                    className="portal-btn-outline"
                    style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                    onClick={handleDownloadTemplate}
                  >
                    <Download size={13} />
                    Download Sample CSV
                  </button>
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  <li><strong>Supported Files:</strong> <code>.csv</code>, <code>.xlsx</code>, or <code>.xls</code> (max 500 rows per upload).</li>
                  <li><strong>Required Columns:</strong> <code>name</code>, <code>email</code>, <code>role</code> (<code>student</code>, <code>teacher</code>, or <code>admin</code>).</li>
                  <li><strong>Optional Columns:</strong> <code>course_level</code> (<code>A1</code>, <code>A2</code>, <code>B1</code> for students), <code>mobile</code> (10 digits), <code>branch</code>, <code>qualification</code>, <code>username</code>, <code>password</code>.</li>
                  <li>If <code>course_level</code> or <code>password</code> is left blank in the file, the fallback options below will be applied.</li>
                </ul>
                <div
                  style={{
                    marginTop: 10,
                    padding: '8px 10px',
                    borderRadius: 8,
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: '0.76rem',
                    fontFamily: 'monospace',
                    color: 'var(--text-secondary)',
                    overflowX: 'auto',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <div><strong>Header:</strong> name,email,role,course_level,mobile,branch,qualification,username,password</div>
                  <div><strong>Example:</strong> Aarav Patel,aarav@example.com,student,A1,9876543210,Nadiad,B.Com,aarav.p,Welcome@123</div>
                </div>
              </div>

              {/* File Picker */}
              <div className="manage-modal-section">
                <div className="manage-modal-section-title">1. Choose CSV or Excel File</div>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '12px 14px',
                    borderRadius: 10,
                    border: '1px dashed var(--border-strong)',
                    background: 'var(--bg-subtle)',
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.86rem', color: 'var(--text-primary)' }}>
                    <Upload size={16} color="var(--color-accent, #4338ca)" />
                    {parsing ? 'Reading file...' : fileName || 'Click to select .csv, .xlsx, or .xls file...'}
                  </span>
                  <span className="portal-btn-outline" style={{ padding: '4px 10px', fontSize: '0.78rem' }}>
                    Browse
                  </span>
                  <input
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    onChange={handleFileChange}
                    style={{ display: 'none' }}
                    disabled={parsing}
                  />
                </label>
              </div>

              {/* Default Fallbacks */}
              <div className="manage-modal-section">
                <div className="manage-modal-section-title">2. Fallback Settings (When Blank in File)</div>
                <div className="manage-modal-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
                  <div className="auth-field">
                    <label>Default Student Course</label>
                    <select
                      className="auth-input"
                      value={defaultCourseLevel}
                      onChange={(e) => setDefaultCourseLevel(e.target.value)}
                    >
                      <option value="">Use File / None</option>
                      <option value="A1">A1</option>
                      <option value="A2">A2</option>
                      <option value="B1">B1</option>
                    </select>
                  </div>
                  <div className="auth-field">
                    <label>Default Branch</label>
                    <select
                      className="auth-input"
                      value={defaultBranchId}
                      onChange={(e) => setDefaultBranchId(e.target.value)}
                    >
                      {branches.map((br) => (
                        <option key={br.id} value={br.id}>
                          {br.name} ({br.code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="auth-field">
                    <label>Default Password</label>
                    <input
                      className="auth-input"
                      type="text"
                      placeholder="Min 8 chars (if blank)"
                      value={defaultPassword}
                      onChange={(e) => setDefaultPassword(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* Live Preview */}
              {parsedRows.length > 0 && (
                <div className="manage-modal-section">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
                    <span className="manage-modal-section-title" style={{ marginBottom: 0 }}>
                      3. Preview ({parsedRows.length} rows)
                    </span>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <span className="portal-badge indigo">Students: {roleCounts.student}</span>
                      <span className="portal-badge amber">Teachers: {roleCounts.teacher}</span>
                      <span className="portal-badge green">Admins: {roleCounts.admin}</span>
                    </div>
                  </div>
                  <div className="portal-table-wrap" style={{ maxHeight: 190, overflowY: 'auto' }}>
                    <table className="portal-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Email</th>
                          <th>Role</th>
                          <th>Course</th>
                          <th>Mobile</th>
                        </tr>
                      </thead>
                      <tbody>
                        {parsedRows.slice(0, 50).map((r, i) => (
                          <tr key={`${r.email}-${i}`}>
                            <td>{r.name || '—'}</td>
                            <td>{r.email || '—'}</td>
                            <td>{r.role}</td>
                            <td>{r.role === 'student' ? r.courseLevel || defaultCourseLevel || '—' : '—'}</td>
                            <td>{r.mobile || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="manage-modal-footer">
              <button type="button" className="portal-btn-outline" onClick={handleClose} disabled={submitting}>
                Cancel
              </button>
              <button type="submit" className="portal-btn-primary" disabled={submitting || parsing || parsedRows.length === 0}>
                {submitting ? 'Importing...' : `Import ${parsedRows.length || ''} Users`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
