import React, { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { apiRequest } from '../../services/api.js';

export default function TeacherBatchesView({ onSelectBatch }) {
  const [batches, setBatches] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadBatches = useCallback(async () => {
    try {
      setError('');
      const data = await apiRequest('/teacher/batches');
      setBatches(data.batches || []);
    } catch (err) {
      setError(err.message || 'Failed to load assigned batches');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBatches();
    window.addEventListener('focus', loadBatches);
    return () => window.removeEventListener('focus', loadBatches);
  }, [loadBatches]);

  const filtered = batches.filter((b) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (b.name || '').toLowerCase().includes(q) ||
      (b.level || '').toLowerCase().includes(q) ||
      (b.timing || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="portal-panel">
      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">My batches</h1>
          <p className="portal-page-sub">Batches assigned to you by the administrator</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div className="portal-header-search">
            <Search size={14} className="portal-header-search-icon" />
            <input
              type="text"
              className="portal-header-search-input"
              placeholder="Search batches..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button type="button" className="portal-btn-outline" onClick={loadBatches}>
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="portal-section-card" style={{ color: '#b91c1c', borderColor: '#fecaca', background: '#fef2f2' }}>
          {error}
        </div>
      )}

      <div className="portal-card">
        <table className="portal-table">
          <thead>
            <tr>
              <th>Batch</th>
              <th>Level</th>
              <th>Timing</th>
              <th>Students</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Loading batches...</td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                  {batches.length === 0 ? 'No batches assigned yet.' : 'No batches match your search.'}
                </td>
              </tr>
            ) : (
              filtered.map((b) => (
                <tr key={b.id}>
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{b.name}</div>
                    {b.description && (
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{b.description}</div>
                    )}
                  </td>
                  <td><span className="portal-pill">{b.level}</span></td>
                  <td style={{ color: 'var(--text-secondary)' }}>{b.timing || '-'}</td>
                  <td>{b.student_count ?? 0}</td>
                  <td>{b.is_active ? 'Active' : 'Inactive'}</td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      type="button"
                      className="portal-btn-outline"
                      onClick={() => onSelectBatch?.(String(b.id))}
                    >
                      View students
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
