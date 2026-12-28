import React, { useCallback, useEffect, useState } from 'react';
import { BarChart3, Layers, Users2 } from 'lucide-react';
import { apiRequest } from '../../shared/api/client.js';
import {
  DirectorySearch,
  DirectoryTabs,
  RowMenu,
  Pagination,
  countText,
} from '../../components/DirectoryUI.jsx';

export default function TeacherBatchesView({ onSelectBatch, onNavigate }) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [batches, setBatches] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'inactive'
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
    return (b.name || '').toLowerCase().includes(q) || (b.level || '').toLowerCase().includes(q);
  });

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  const shown = filtered.slice((current - 1) * pageSize, current * pageSize);
  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, pageSize]);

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

      <DirectoryTabs
        tabs={tabs}
        current={statusFilter}
        counts={Object.fromEntries(tabs.map((t) => [t.key, t.count]))}
        onPick={setStatusFilter}
        ariaLabel="Filter batches by status"
      />

      <div className="ud-filters">
        <DirectorySearch value={search} onChange={setSearch} placeholder="Search batches" />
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
            {shown.map((b) => {
              const isActive = Boolean(b.is_active);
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
                    <RowMenu
                      label={b.name}
                      items={[
                        {
                          key: 'students',
                          label: 'View students',
                          icon: <Users2 size={15} />,
                          onPick: () => onSelectBatch?.(String(b.id)),
                        },
                        {
                          key: 'analytics',
                          label: 'Analytics',
                          icon: <BarChart3 size={15} />,
                          onPick: () =>
                            onNavigate?.('analysis', { batchId: b.id, batchName: b.name }),
                        },
                      ]}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {!filtered.length && (
          <div className="ud-empty">
            <strong>
              {loading ? 'Loading batches…' : q ? 'No batch matches that search' : 'No batches yet'}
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
      <Pagination
        page={current}
        pages={pages}
        pageSize={pageSize}
        total={filtered.length}
        from={filtered.length ? (current - 1) * pageSize + 1 : 0}
        to={Math.min(current * pageSize, filtered.length)}
        noun="batches"
        loading={loading}
        onPage={setPage}
        onPageSize={setPageSize}
      />
    </section>
  );
}
