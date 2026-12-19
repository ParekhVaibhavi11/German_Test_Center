import React, { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../services/api.js';

export default function TeacherBatchesView({ onSelectBatch }) {
  const [batches, setBatches] = useState([]);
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

  return (
    <div>
      <div className="portal-page-header">
        <div>
          <h1 className="portal-page-title">My batches</h1>
          <p className="portal-page-sub">Batches assigned to you by the administrator</p>
        </div>
        <button type="button" className="portal-btn-outline" onClick={loadBatches}>
          Refresh
        </button>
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
                <td colSpan={6} style={{ textAlign: 'center', color: '#6b7280' }}>Loading batches...</td>
              </tr>
            ) : batches.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', color: '#6b7280' }}>No batches assigned yet.</td>
              </tr>
            ) : (
              batches.map((b) => (
                <tr key={b.id}>
                  <td>
                    <div style={{ fontWeight: 600, color: '#111827' }}>{b.name}</div>
                    {b.description && (
                      <div style={{ fontSize: '0.78rem', color: '#6b7280' }}>{b.description}</div>
                    )}
                  </td>
                  <td><span className="portal-pill">{b.level}</span></td>
                  <td style={{ color: '#4b5563' }}>{b.timing || '-'}</td>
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
