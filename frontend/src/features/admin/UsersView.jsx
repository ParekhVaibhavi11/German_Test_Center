import React, { useEffect, useState } from 'react';
import { Download, MoreVertical, UserPlus } from 'lucide-react';
import { apiRequest } from '../../services/api.js';

function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'U';
}

export default function UsersView({ refreshKey }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('all'); // 'all' | 'pending' | 'student' | 'teacher' | 'admin'
  const [search, setSearch] = useState('');
  const [openMenuId, setOpenMenuId] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    username: '',
    name: '',
    email: '',
    mobile: '',
    qualification: '',
    password: '',
    role: 'student',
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
      const data = await apiRequest(`/admin/users?${params.toString()}`);
      setUsers(data.users || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [tab, refreshKey]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadUsers();
  };

  const handleStatusChange = async (userId, status) => {
    setOpenMenuId(null);
    await apiRequest(`/admin/users/${userId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    loadUsers();
  };

  const handleRoleChange = async (userId, role) => {
    setOpenMenuId(null);
    await apiRequest(`/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
    loadUsers();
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
      setCreateForm({ username: '', name: '', email: '', mobile: '', qualification: '', password: '', role: 'student' });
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
    <div>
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

      <div className="portal-tabs">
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

      <form className="portal-toolbar" onSubmit={handleSearchSubmit}>
        <input
          className="portal-search"
          type="text"
          placeholder="Search name, username, or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button type="submit" className="portal-btn-outline">Search</button>
      </form>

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
            ) : users.length === 0 ? (
              <tr><td colSpan={6}>No users found.</td></tr>
            ) : (
              users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className="portal-avatar">{getInitials(u.name)}</span>
                      <div>
                        <div style={{ fontWeight: 600 }}>{u.name}</div>
                        <div style={{ fontSize: '0.78rem', color: '#6b7280' }}>{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="portal-badge indigo">{u.role}</span>
                  </td>
                  <td>
                    {u.batches?.length > 0
                      ? u.batches.map((b) => b.name).join(', ')
                      : <span style={{ color: '#9ca3af' }}>Unassigned</span>}
                  </td>
                  <td>
                    <span
                      className={`portal-badge ${
                        u.status === 'approved' ? 'green' : u.status === 'pending' ? 'amber' : 'red'
                      }`}
                    >
                      {u.status}
                    </span>
                  </td>
                  <td style={{ color: '#6b7280', fontSize: '0.8rem' }}>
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
                          {u.status !== 'approved' && (
                            <button type="button" className="portal-menu-item" onClick={() => handleStatusChange(u.id, 'approved')}>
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
    </div>
  );
}
