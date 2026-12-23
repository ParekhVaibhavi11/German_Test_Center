import React, { useEffect, useMemo, useState } from 'react';
import { Download, MoreVertical, Search, UserPlus, X } from 'lucide-react';
import { apiRequest } from '../../services/api.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import { useOutsideMenuClose } from '../../hooks/useOutsideMenuClose.js';

function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'U';
}

export default function UsersView({ refreshKey, initialTab = 'all' }) {
  const [users, setUsers] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(initialTab); // 'all' | 'pending' | 'student' | 'teacher' | 'admin'
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [removingIds, setRemovingIds] = useState([]);
  const [openMenuId, setOpenMenuId] = useState(null);
  useOutsideMenuClose(Boolean(openMenuId), () => setOpenMenuId(null));
  const [showCreate, setShowCreate] = useState(false);
  const [manageUser, setManageUser] = useState(null);
  const [approveTarget, setApproveTarget] = useState(null);
  const [createForm, setCreateForm] = useState({
    username: '',
    name: '',
    email: '',
    mobile: '',
    qualification: '',
    password: '',
    role: 'student',
    courseLevel: 'A1',
  });
  const [error, setError] = useState('');

  const loadUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (tab === 'pending') params.set('status', 'pending');
      if (['student', 'teacher', 'admin'].includes(tab)) params.set('role', tab);
      if (search.trim()) params.set('q', search.trim());
      const [data, bData] = await Promise.all([
        apiRequest(`/admin/users?${params.toString()}`),
        apiRequest('/admin/batches'),
      ]);
      setUsers(data.users || []);
      setBatches(bData.batches || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
    const onFocus = () => loadUsers();
    window.addEventListener('focus', onFocus);
    const timer = setInterval(loadUsers, 20000);
    return () => {
      window.removeEventListener('focus', onFocus);
      clearInterval(timer);
    };
  }, [tab, refreshKey]);

  const filteredUsers = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.username || '').toLowerCase().includes(q)
    );
  }, [users, debouncedSearch]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadUsers();
  };

  const matchesActiveTab = (u) => {
    if (tab === 'pending') return u.status === 'pending';
    if (['student', 'teacher', 'admin'].includes(tab)) return u.role === tab;
    return true;
  };

  const applyRowUpdate = (userId, patch) => {
    const target = users.find((u) => u.id === userId);
    const updated = target ? { ...target, ...patch } : null;
    if (updated && !matchesActiveTab(updated)) {
      setRemovingIds((prev) => [...prev, userId]);
      setTimeout(() => {
        setUsers((prev) => prev.filter((u) => u.id !== userId));
        setRemovingIds((prev) => prev.filter((id) => id !== userId));
      }, 250);
    } else {
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, ...patch } : u)));
    }
  };

  const handleStatusChange = async (userId, status, courseLevel) => {
    setOpenMenuId(null);
    const body = { status };
    if (courseLevel !== undefined) {
      body.courseLevel = courseLevel || null;
    }
    const res = await apiRequest(`/admin/users/${userId}/status`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
    applyRowUpdate(userId, {
      status,
      ...(res?.user?.course_level !== undefined ? { course_level: res.user.course_level } : {}),
    });
  };

  const handleConfirmApprove = async (e) => {
    e.preventDefault();
    if (!approveTarget) return;
    setError('');
    try {
      await handleStatusChange(approveTarget.user.id, 'approved', approveTarget.courseLevel);
      setApproveTarget(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRoleChange = async (userId, role) => {
    setOpenMenuId(null);
    await apiRequest(`/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
    applyRowUpdate(userId, { role, status: 'approved' });
  };

  const openManageModal = (u) => {
    setOpenMenuId(null);
    setManageUser({
      id: u.id,
      name: u.name || '',
      username: u.username || '',
      email: u.email || '',
      mobile: u.mobile || '',
      qualification: u.qualification || '',
      address: u.address || '',
      subject: u.subject || '',
      role: u.role || 'student',
      courseLevel: u.course_level || '',
      status: u.status || 'approved',
      batchIds: (u.batches || []).map((b) => b.id),
    });
  };

  const handleSaveManage = async (e) => {
    e.preventDefault();
    if (!manageUser) return;
    setError('');
    try {
      const res = await apiRequest(`/admin/users/${manageUser.id}`, {
        method: 'PATCH',
        body: JSON.stringify(manageUser),
      });
      const updatedBatches = batches.filter((b) => manageUser.batchIds.includes(b.id));
      applyRowUpdate(manageUser.id, { ...res.user, batches: updatedBatches });
      setManageUser(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleManageBatch = (batchId) => {
    setManageUser((prev) => {
      const exists = prev.batchIds.includes(batchId);
      return {
        ...prev,
        batchIds: exists
          ? prev.batchIds.filter((id) => id !== batchId)
          : [...prev.batchIds, batchId],
      };
    });
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/admin/users', {
        method: 'POST',
        body: JSON.stringify(createForm),
      });
      setShowCreate(false);
      setCreateForm({ username: '', name: '', email: '', mobile: '', qualification: '', password: '', role: 'student', courseLevel: 'A1' });
      loadUsers();
    } catch (err) {
      setError(err.message);
    }
  };

  const exportCsv = () => {
    const headers = ['Name', 'Username', 'Email', 'Mobile', 'Role', 'Status'];
    const rows = users.map((u) => [u.name, u.username || '', u.email, u.mobile || '', u.role, u.status]);
    const csv = [headers, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bff-users.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="portal-panel">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Users &amp; Approvals</h1>
          <p className="portal-page-sub">{users.length} users</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="portal-btn-outline" onClick={exportCsv}>
            <Download size={15} />
            Export CSV
          </button>
          <button type="button" className="portal-btn-primary" onClick={() => setShowCreate(true)}>
            <UserPlus size={15} />
            Create user
          </button>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          borderBottom: '1px solid var(--border-color)',
          marginBottom: 16,
          paddingBottom: 6,
        }}
      >
        <div className="portal-tabs" style={{ marginBottom: 0, borderBottom: 'none' }}>
          {[
            { id: 'all', label: 'All Users' },
            { id: 'pending', label: 'Pending Approval' },
            { id: 'student', label: 'Students' },
            { id: 'teacher', label: 'Teachers' },
            { id: 'admin', label: 'Admins' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              className={`portal-tab ${tab === t.id ? 'active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="portal-header-search">
          <Search size={14} className="portal-header-search-icon" />
          <input
            type="text"
            className="portal-header-search-input"
            style={{ width: 320, paddingRight: 28 }}
            placeholder="Search name, username, or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="portal-search-clear"
              onClick={() => setSearch('')}
              aria-label="Clear search"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {error && <div className="auth-alert error">{error}</div>}

      <div className="portal-card">
        <table className="portal-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Role</th>
              <th>Batches</th>
              <th>Status</th>
              <th>Joined</th>
              <th style={{ width: 60 }}></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6}>Loading users...</td></tr>
            ) : filteredUsers.length === 0 ? (
              <tr><td colSpan={6}>No users found.</td></tr>
            ) : (
              filteredUsers.map((u) => (
                <tr key={u.id} className={removingIds.includes(u.id) ? 'row-removing' : ''}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className="portal-avatar">{getInitials(u.name)}</span>
                      <div>
                        <div style={{ fontWeight: 600 }}>{u.name}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span className="portal-badge indigo">{u.role}</span>
                      {u.role === 'student' && u.course_level && (
                        <span className="portal-badge green">{u.course_level}</span>
                      )}
                    </div>
                  </td>
                  <td>
                    {u.batches?.length > 0
                      ? u.batches.map((b) => b.name).join(', ')
                      : <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>}
                  </td>
                  <td>
                    <span
                      className={`portal-badge ${u.status === 'approved' ? 'green' : u.status === 'pending' ? 'amber' : 'red'
                        }`}
                    >
                      {u.status}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                    {new Date(u.created_at).toLocaleDateString()}
                  </td>
                  <td>
                    <div className="portal-menu-wrap">
                      <button
                        type="button"
                        className="portal-btn-outline"
                        style={{ padding: '5px 8px' }}
                        onClick={() => setOpenMenuId(openMenuId === u.id ? null : u.id)}
                      >
                        <MoreVertical size={15} />
                      </button>
                      {openMenuId === u.id && (
                        <div className="portal-menu-dropdown">
                          <button type="button" className="portal-menu-item" onClick={() => openManageModal(u)}>
                            Manage User
                          </button>
                          {u.status !== 'approved' && (
                            <button
                              type="button"
                              className="portal-menu-item"
                              onClick={() => {
                                if (u.role === 'student') {
                                  setOpenMenuId(null);
                                  setApproveTarget({ user: u, courseLevel: u.course_level || 'A1' });
                                } else {
                                  handleStatusChange(u.id, 'approved');
                                }
                              }}
                            >
                              Approve User
                            </button>
                          )}
                          {u.status !== 'rejected' && (
                            <button type="button" className="portal-menu-item danger" onClick={() => handleStatusChange(u.id, 'rejected')}>
                              Reject / Deactivate
                            </button>
                          )}
                          {u.role !== 'teacher' && (
                            <button type="button" className="portal-menu-item" onClick={() => handleRoleChange(u.id, 'teacher')}>
                              Make Teacher
                            </button>
                          )}
                          {u.role !== 'student' && (
                            <button type="button" className="portal-menu-item" onClick={() => handleRoleChange(u.id, 'student')}>
                              Make Student
                            </button>
                          )}
                          {u.role !== 'admin' && (
                            <button type="button" className="portal-menu-item" onClick={() => handleRoleChange(u.id, 'admin')}>
                              Make Admin
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {manageUser && (
        <div className="portal-modal-backdrop" onClick={() => setManageUser(null)}>
          <div className="portal-modal" style={{ maxWidth: 600, maxHeight: '90vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <h3>Manage User — {manageUser.name}</h3>
            <form onSubmit={handleSaveManage}>
              <div className="auth-grid-2">
                <div className="auth-field">
                  <label>Full Name</label>
                  <input className="auth-input" required value={manageUser.name} onChange={(e) => setManageUser({ ...manageUser, name: e.target.value })} />
                </div>
                <div className="auth-field">
                  <label>Username</label>
                  <input className="auth-input" value={manageUser.username} onChange={(e) => setManageUser({ ...manageUser, username: e.target.value })} />
                </div>
                <div className="auth-field">
                  <label>Email</label>
                  <input className="auth-input" type="email" required value={manageUser.email} onChange={(e) => setManageUser({ ...manageUser, email: e.target.value })} />
                </div>
                <div className="auth-field">
                  <label>Mobile Number</label>
                  <input className="auth-input" value={manageUser.mobile} onChange={(e) => setManageUser({ ...manageUser, mobile: e.target.value })} />
                </div>
                <div className="auth-field">
                  <label>Role</label>
                  <select className="auth-input" value={manageUser.role} onChange={(e) => setManageUser({ ...manageUser, role: e.target.value })}>
                    <option value="student">Student</option>
                    <option value="teacher">Teacher</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div className="auth-field">
                  <label>Status</label>
                  <select className="auth-input" value={manageUser.status} onChange={(e) => setManageUser({ ...manageUser, status: e.target.value })}>
                    <option value="approved">Approved</option>
                    <option value="pending">Pending</option>
                    <option value="rejected">Rejected / Deactivated</option>
                  </select>
                </div>
                {manageUser.role === 'student' && (
                  <div className="auth-field">
                    <label>Student Course (Priority over Batch)</label>
                    <select
                      className="auth-input"
                      value={manageUser.courseLevel}
                      onChange={(e) => setManageUser({ ...manageUser, courseLevel: e.target.value })}
                    >
                      <option value="">Use Batch Level</option>
                      <option value="A1">A1</option>
                      <option value="A2">A2</option>
                      <option value="B1">B1</option>
                    </select>
                  </div>
                )}
                <div className="auth-field">
                  <label>Qualification</label>
                  <input className="auth-input" placeholder="e.g. MA German / Graduate" value={manageUser.qualification} onChange={(e) => setManageUser({ ...manageUser, qualification: e.target.value })} />
                </div>
                <div className="auth-field">
                  <label>Subject (Teachers)</label>
                  <input className="auth-input" placeholder="e.g. German A1 & A2" value={manageUser.subject} onChange={(e) => setManageUser({ ...manageUser, subject: e.target.value })} />
                </div>
              </div>

              <div className="auth-field">
                <label>Address</label>
                <input className="auth-input" placeholder="Full address" value={manageUser.address} onChange={(e) => setManageUser({ ...manageUser, address: e.target.value })} />
              </div>

              <div className="auth-field">
                <label>Assigned Batches</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                  {batches.map((b) => {
                    const checked = manageUser.batchIds.includes(b.id);
                    return (
                      <label
                        key={b.id}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '6px 10px',
                          borderRadius: 8,
                          border: `1px solid ${checked ? 'var(--accent-blue)' : 'var(--border-strong)'}`,
                          background: checked ? 'var(--accent-blue-soft)' : 'var(--bg-surface)',
                          fontSize: '0.82rem',
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleManageBatch(b.id)}
                        />
                        {b.name} ({b.level})
                      </label>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
                <button type="button" className="portal-btn-outline" onClick={() => setManageUser(null)}>Cancel</button>
                <button type="submit" className="portal-btn-primary">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCreate && (
        <div className="portal-modal-backdrop" onClick={() => setShowCreate(false)}>
          <div className="portal-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Create User</h3>
            <form onSubmit={handleCreateUser}>
              <div className="auth-grid-2">
                <div className="auth-field">
                  <label>Full Name</label>
                  <input className="auth-input" required value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} />
                </div>
                <div className="auth-field">
                  <label>Username</label>
                  <input className="auth-input" value={createForm.username} onChange={(e) => setCreateForm({ ...createForm, username: e.target.value })} />
                </div>
                <div className="auth-field">
                  <label>Email</label>
                  <input className="auth-input" type="email" required value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} />
                </div>
                <div className="auth-field">
                  <label>Mobile</label>
                  <input className="auth-input" value={createForm.mobile} onChange={(e) => setCreateForm({ ...createForm, mobile: e.target.value })} />
                </div>
                <div className="auth-field">
                  <label>Role</label>
                  <select className="auth-input" value={createForm.role} onChange={(e) => setCreateForm({ ...createForm, role: e.target.value })}>
                    <option value="student">Student</option>
                    <option value="teacher">Teacher</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                {createForm.role === 'student' && (
                  <div className="auth-field">
                    <label>Student Course</label>
                    <select
                      className="auth-input"
                      value={createForm.courseLevel}
                      onChange={(e) => setCreateForm({ ...createForm, courseLevel: e.target.value })}
                    >
                      <option value="">Use Batch Level</option>
                      <option value="A1">A1</option>
                      <option value="A2">A2</option>
                      <option value="B1">B1</option>
                    </select>
                  </div>
                )}
                <div className="auth-field">
                  <label>Password</label>
                  <input className="auth-input" type="password" required value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 12 }}>
                <button type="button" className="portal-btn-outline" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" className="portal-btn-primary">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {approveTarget && (
        <div className="portal-modal-backdrop" onClick={() => setApproveTarget(null)}>
          <div className="portal-modal" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <h3>Approve Student — {approveTarget.user.name}</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: 0 }}>
              Select the student&apos;s individual course level. Individual course takes priority over batch level.
            </p>
            <form onSubmit={handleConfirmApprove}>
              <div className="auth-field">
                <label>Course Level</label>
                <select
                  className="auth-input"
                  value={approveTarget.courseLevel}
                  onChange={(e) => setApproveTarget({ ...approveTarget, courseLevel: e.target.value })}
                >
                  <option value="A1">A1</option>
                  <option value="A2">A2</option>
                  <option value="B1">B1</option>
                  <option value="">Use Batch Level</option>
                </select>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
                <button type="button" className="portal-btn-outline" onClick={() => setApproveTarget(null)}>
                  Cancel
                </button>
                <button type="submit" className="portal-btn-primary">
                  Approve Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
