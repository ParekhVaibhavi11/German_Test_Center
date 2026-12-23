import React, { useEffect, useMemo, useState } from 'react';
import { Layers, Pencil, Plus, Search, Trash2, Users, X } from 'lucide-react';
import { apiRequest } from '../../services/api.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import Modal from '../../components/common/Modal.jsx';

export default function BatchesView() {
  const [batches, setBatches] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: '', level: 'A1', timing: '', description: '' });
  const [editBatch, setEditBatch] = useState(null);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [manageBatch, setManageBatch] = useState(null);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [bData, uData] = await Promise.all([
        apiRequest('/admin/batches'),
        apiRequest('/admin/users?status=approved'),
      ]);
      setBatches(bData.batches || []);
      setUsers(uData.users || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const onFocus = () => loadData();
    window.addEventListener('focus', onFocus);
    const timer = setInterval(loadData, 20000);
    return () => {
      window.removeEventListener('focus', onFocus);
      clearInterval(timer);
    };
  }, []);

  const filteredBatches = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return batches;
    return batches.filter(
      (b) =>
        (b.name || '').toLowerCase().includes(q) ||
        (b.level || '').toLowerCase().includes(q) ||
        (b.timing || '').toLowerCase().includes(q) ||
        (b.description || '').toLowerCase().includes(q)
    );
  }, [batches, debouncedSearch]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/admin/batches', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setShowCreate(false);
      setForm({ name: '', level: 'A1', timing: '', description: '' });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editBatch) return;
    setError('');
    try {
      const res = await apiRequest(`/admin/batches/${editBatch.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: editBatch.name,
          level: editBatch.level,
          timing: editBatch.timing,
          description: editBatch.description,
        }),
      });
      setBatches((prev) => prev.map((b) => (b.id === editBatch.id ? { ...b, ...res.batch } : b)));
      setEditBatch(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleActive = async (batch) => {
    await apiRequest(`/admin/batches/${batch.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active: !batch.is_active }),
    });
    loadData();
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!selectedUserId || !manageBatch) return;
    const u = users.find((x) => String(x.id) === String(selectedUserId));
    const memberRole = u?.role === 'teacher' ? 'teacher' : 'student';
    await apiRequest(`/admin/batches/${manageBatch.id}/members`, {
      method: 'POST',
      body: JSON.stringify({ userId: Number(selectedUserId), memberRole }),
    });
    setSelectedUserId('');
    const updated = await apiRequest('/admin/batches');
    setBatches(updated.batches || []);
    setManageBatch((updated.batches || []).find((b) => b.id === manageBatch.id) || null);
  };

  const handleRemoveMember = async (userId) => {
    if (!manageBatch) return;
    await apiRequest(`/admin/batches/${manageBatch.id}/members/${userId}`, {
      method: 'DELETE',
    });
    const updated = await apiRequest('/admin/batches');
    setBatches(updated.batches || []);
    setManageBatch((updated.batches || []).find((b) => b.id === manageBatch.id) || null);
  };

  return (
    <div className="portal-panel">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">Batches</h1>
          <p className="portal-page-sub">{batches.length} batches</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div className="portal-header-search">
            <Search size={14} className="portal-header-search-icon" />
            <input
              type="text"
              className="portal-header-search-input"
              style={{ width: 320, paddingRight: 28 }}
              placeholder="Search batches by name, level, or timing..."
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
          <button type="button" className="portal-btn-primary" onClick={() => setShowCreate(true)}>
            <Plus size={15} />
            Create batch
          </button>
        </div>
      </div>

      {error && <div className="auth-alert error">{error}</div>}

      <div className="portal-card">
        <table className="portal-table">
          <thead>
            <tr>
              <th>Batch</th>
              <th>Level</th>
              <th>Timing</th>
              <th>Students</th>
              <th>Teachers</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7}>Loading batches...</td></tr>
            ) : filteredBatches.length === 0 ? (
              <tr><td colSpan={7}>No batches found.</td></tr>
            ) : (
              filteredBatches.map((b) => {
                const students = (b.members || []).filter((m) => m.member_role === 'student');
                const teachers = (b.members || []).filter((m) => m.member_role === 'teacher');
                return (
                  <tr key={b.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Layers size={16} color="#4f46e5" />
                        <div>
                          <div style={{ fontWeight: 600 }}>{b.name}</div>
                          {b.description && (
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{b.description}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td><span className="portal-badge indigo">{b.level}</span></td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: '0.82rem' }}>{b.timing || <span style={{ color: 'var(--text-muted)' }}>Not set</span>}</td>
                    <td>{students.length}</td>
                    <td>{teachers.map((t) => t.name).join(', ') || <span style={{ color: 'var(--text-muted)' }}>None</span>}</td>
                    <td>
                      <span className={`portal-badge ${b.is_active ? 'green' : 'gray'}`}>
                        {b.is_active ? 'Active' : 'Archived'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button type="button" className="portal-btn-outline" onClick={() => setEditBatch({ ...b, timing: b.timing || '', description: b.description || '' })}>
                          <Pencil size={14} />
                          Edit
                        </button>
                        <button type="button" className="portal-btn-outline" onClick={() => setManageBatch(b)}>
                          <Users size={14} />
                          Members
                        </button>
                        <button type="button" className="portal-btn-outline" onClick={() => toggleActive(b)}>
                          {b.is_active ? 'Archive' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <Modal open={Boolean(editBatch)} onClose={() => setEditBatch(null)} title="Edit Batch">
        {editBatch && (
          <form onSubmit={handleSaveEdit}>
            <div className="auth-field">
              <label>Batch Name</label>
              <input className="auth-input" required value={editBatch.name} onChange={(e) => setEditBatch({ ...editBatch, name: e.target.value })} />
            </div>
            <div className="auth-field">
              <label>Level</label>
              <select className="auth-input" value={editBatch.level} onChange={(e) => setEditBatch({ ...editBatch, level: e.target.value })}>
                <option value="A1">A1</option>
                <option value="A2">A2</option>
                <option value="B1">B1</option>
              </select>
            </div>
            <div className="auth-field">
              <label>Timing</label>
              <input className="auth-input" placeholder="e.g. 09:00 AM - 11:00 AM" value={editBatch.timing} onChange={(e) => setEditBatch({ ...editBatch, timing: e.target.value })} />
            </div>
            <div className="auth-field">
              <label>Description</label>
              <input className="auth-input" value={editBatch.description} onChange={(e) => setEditBatch({ ...editBatch, description: e.target.value })} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="portal-btn-outline" onClick={() => setEditBatch(null)}>Cancel</button>
              <button type="submit" className="portal-btn-primary">Save Changes</button>
            </div>
          </form>
        )}
      </Modal>

      {showCreate && (
        <div className="portal-modal-backdrop" onClick={() => setShowCreate(false)}>
          <div className="portal-modal" onClick={(e) => e.stopPropagation()}>
            <h3>Create Batch</h3>
            <form onSubmit={handleCreate}>
              <div className="auth-field">
                <label>Batch Name</label>
                <input
                  className="auth-input"
                  placeholder="e.g. Batch Alpha — Morning A1"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="auth-field">
                <label>Level</label>
                <select
                  className="auth-input"
                  value={form.level}
                  onChange={(e) => setForm({ ...form, level: e.target.value })}
                >
                  <option value="A1">A1</option>
                  <option value="A2">A2</option>
                  <option value="B1">B1</option>
                </select>
              </div>
              <div className="auth-field">
                <label>Timing</label>
                <input
                  className="auth-input"
                  placeholder="e.g. 09:00 AM - 11:00 AM"
                  value={form.timing}
                  onChange={(e) => setForm({ ...form, timing: e.target.value })}
                />
              </div>
              <div className="auth-field">
                <label>Description</label>
                <input
                  className="auth-input"
                  placeholder="Optional schedule or notes"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="portal-btn-outline" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" className="portal-btn-primary">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {manageBatch && (
        <div className="portal-modal-backdrop" onClick={() => setManageBatch(null)}>
          <div className="portal-modal" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
            <h3>Manage Members — {manageBatch.name}</h3>
            <form onSubmit={handleAddMember} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
              <select
                className="portal-select"
                style={{ flex: 1 }}
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
              >
                <option value="">Select approved student or teacher...</option>
                {users
                  .filter((u) => u.role === 'student' || u.role === 'teacher')
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.role}) — {u.email}
                    </option>
                  ))}
              </select>
              <button type="submit" className="portal-btn-primary">Assign</button>
            </form>

            <div style={{ maxHeight: 280, overflowY: 'auto', border: '1px solid var(--border-color)', borderRadius: 8 }}>
              {(manageBatch.members || []).length === 0 ? (
                <div style={{ padding: 16, color: 'var(--text-muted)', fontSize: '0.875rem' }}>No members assigned yet.</div>
              ) : (
                manageBatch.members.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 14px',
                      borderBottom: '1px solid var(--border-color)',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{m.name}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {m.email} &bull; <span className="portal-badge indigo">{m.member_role}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="portal-btn-outline"
                      style={{ color: '#dc2626', padding: '5px 8px' }}
                      onClick={() => handleRemoveMember(m.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
              <button type="button" className="portal-btn-outline" onClick={() => setManageBatch(null)}>Done</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
