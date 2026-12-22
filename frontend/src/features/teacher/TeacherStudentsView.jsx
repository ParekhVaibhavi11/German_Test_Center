import React, { useCallback, useEffect, useState } from 'react';
import SearchToolbar from '../../components/common/SearchToolbar.jsx';
import { apiRequest } from '../../services/api.js';

export default function TeacherStudentsView({ initialBatchId = '' }) {
  const [batches, setBatches] = useState([]);
  const [students, setStudents] = useState([]);
  const [batchId, setBatchId] = useState(initialBatchId);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setBatchId(initialBatchId);
  }, [initialBatchId]);

  const loadData = useCallback(async () => {
    try {
      setError('');
      const query = batchId ? `?batchId=${encodeURIComponent(batchId)}` : '';
      const [batchRes, studentRes] = await Promise.all([
        apiRequest('/teacher/batches'),
        apiRequest(`/teacher/students${query}`),
      ]);
      setBatches(batchRes.batches || []);
      setStudents(studentRes.students || []);
    } catch (err) {
      setError(err.message || 'Failed to load students');
    } finally {
      setLoading(false);
    }
  }, [batchId]);

  useEffect(() => {
    loadData();
    window.addEventListener('focus', loadData);
    const timer = setInterval(loadData, 20000);
    return () => {
      window.removeEventListener('focus', loadData);
      clearInterval(timer);
    };
  }, [loadData]);

  const filtered = students.filter((s) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q);
  });

  return (
    <div className="portal-panel">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">My students</h1>
          <p className="portal-page-sub">Students enrolled in your assigned batches</p>
        </div>
        <button type="button" className="portal-btn-outline" onClick={loadData}>
          Refresh
        </button>
      </div>

      <SearchToolbar
        value={search}
        onChange={setSearch}
        placeholder="Search by name or email..."
      >
        <select
          className="portal-select"
          value={batchId}
          onChange={(e) => setBatchId(e.target.value)}
        >
          <option value="">All assigned batches</option>
          {batches.map((b) => (
            <option key={b.id} value={String(b.id)}>
              {b.name} ({b.level})
            </option>
          ))}
        </select>
      </SearchToolbar>

      {error && (
        <div className="portal-section-card" style={{ color: '#b91c1c', borderColor: '#fecaca', background: '#fef2f2' }}>
          {error}
        </div>
      )}

      <div className="portal-card">
        <table className="portal-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Batches</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Loading students...</td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No students found.</td>
              </tr>
            ) : (
              filtered.map((s) => (
                <tr key={s.id}>
                  <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{s.name}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{s.email}</td>
                  <td>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {(s.batches || []).map((b) => (
                        <span key={b.id} className="portal-pill">
                          {b.name}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td>{s.status}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
