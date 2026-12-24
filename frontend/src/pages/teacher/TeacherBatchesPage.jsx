import React, { useCallback, useEffect, useState } from 'react';
import { BarChart3, Layers, MoreVertical, Search, Users2 } from 'lucide-react';
import { apiRequest } from '../../shared/api/api.js';
import { useOutsideMenuClose } from '../../hooks/useOutsideMenuClose.js';
import '../../shared/styles/directory.css';

const countText = (n, one, many = `${one}s`) =>
  `${Number(n || 0).toLocaleString()} ${Number(n || 0) === 1 ? one : many}`;

export default function TeacherBatchesView({ onSelectBatch, onNavigate }) {
  const [batches, setBatches] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'inactive'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openMenuId, setOpenMenuId] = useState(null);

  useOutsideMenuClose(openMenuId !== null, () => setOpenMenuId(null));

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

  const totalCount = batches.length;
  const activeCount = batches.filter((b) => Boolean(b.is_active)).length;
  const inactiveCount = Math.max(0, totalCount - activeCount);

  const tabs = [
    { key: 'all', label: 'All', count: totalCount },
    { key: 'active', label: 'Active', count: activeCount },
    { key: 'inactive', label: 'Inactive', count: inactiveCount },
  ];

  const q = search.trim().toLowerCase();
  const filtered = batches.filter((b) => {
    if (statusFilter === 'active' && !b.is_active) return false;
    if (statusFilter === 'inactive' && b.is_active) return false;
    if (!q) return true;
    return (
      (b.name || '').toLowerCase().includes(q) ||
      (b.level || '').toLowerCase().includes(q)
    );
  });

  return (
    <section className="ud">
      <header className="ud-head">
        <div>
          <h2 className="ud-title">Assigned batches</h2>
          <p className="ud-sub">
            {countText(totalCount, 'batch', 'batches')} · {activeCount.toLocaleString()} active ·{' '}
            {inactiveCount.toLocaleString()} inactive
            {q && <> matching &ldquo;{search.trim()}&rdquo;</>}
          </p>
        </div>
      </header>

      <div className="ud-tabs" role="tablist" aria-label="Filter batches by status">
        {tabs.map((tab) => {
          const isCurrent = statusFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              className={`ud-tab ${isCurrent ? 'is-current' : ''}`}
              onClick={() => {
                setStatusFilter(tab.key);
                setOpenMenuId(null);
              }}
            >
              <span>{tab.label}</span>
              <span className="ud-tab-count">{tab.count}</span>
            </button>
          );
        })}
      </div>

      <div className="ud-filters">
        <div className="ud-search">
          <Search size={15} aria-hidden="true" />
          <input
            type="text"
            value={search}
            placeholder="Search batches"
            aria-label="Search batches"
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {search && (
          <button type="button" className="ud-clear" onClick={() => setSearch('')}>
            Clear search
          </button>
        )}
      </div>

      {error && (
        <p className="ud-error" role="alert">
          {error}
        </p>
      )}

      <div className="ud-table-wrap">
        <table className="ud-table">
          <thead>
            <tr>
              <th scope="col">Batch</th>
              <th scope="col">Students</th>
              <th scope="col">Status</th>
              <th scope="col">
                <span className="ud-sr">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((b) => {
              const isActive = Boolean(b.is_active);
              const isMenuOpen = openMenuId === b.id;
              return (
                <tr key={b.id} className="ud-row">
                  <td>
                    <div className="ud-cell-user">
                      <span className="ud-avatar" aria-hidden="true">
                        <Layers size={16} />
                      </span>
                      <div className="ud-identity">
                        <button
                          type="button"
                          className="ud-name"
                          onClick={() => onSelectBatch?.(String(b.id))}
                        >
                          {b.name}
                        </button>
                        {b.level && <span className="ud-email">{b.level}</span>}
                      </div>
                    </div>
                  </td>
                  <td className="ud-cell-batch">{countText(b.student_count ?? 0, 'student')}</td>
                  <td>
                    <span className={`ud-status ${isActive ? 'is-active' : 'is-inactive'}`}>
                      {isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="ud-cell-actions">
                    <div className="ud-menu-wrap portal-menu-wrap">
                      <button
                        type="button"
                        className="ud-menu-btn"
                        aria-label={`Actions for ${b.name}`}
                        aria-haspopup="menu"
                        aria-expanded={isMenuOpen}
                        onClick={() => setOpenMenuId(isMenuOpen ? null : b.id)}
                      >
                        <MoreVertical size={16} />
                      </button>
                      {isMenuOpen && (
                        <div className="ud-menu" role="menu">
                          <button
                            type="button"
                            className="ud-menu-item"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenuId(null);
                              onSelectBatch?.(String(b.id));
                            }}
                          >
                            <Users2 size={15} />
                            <span>View students</span>
                          </button>
                          <button
                            type="button"
                            className="ud-menu-item"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenuId(null);
                              onNavigate?.('analysis');
                            }}
                          >
                            <BarChart3 size={15} />
                            <span>Analytics</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {!filtered.length && (
          <div className="ud-empty">
            <strong>
              {loading
                ? 'Loading batches…'
                : q
                  ? 'No batch matches that search'
                  : 'No batches yet'}
            </strong>
            <p>
              {loading
                ? 'One moment.'
                : q
                  ? 'Try a different batch name.'
                  : 'Batches you are assigned to appear here.'}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
