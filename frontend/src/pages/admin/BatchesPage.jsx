import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Layers,
  Layers3,
  MoreVertical,
  Pencil,
  Search,
  UserCog,
  Users2,
} from 'lucide-react';
import { batchesApi } from '../../features/batches/api/batches.api.js';
import BatchFormModal from '../../features/batches/components/BatchFormModal.jsx';
import TeacherAssignmentsModal from '../../features/batches/components/TeacherAssignmentsModal.jsx';
import { useDebounce } from '../../hooks/useDebounce.js';
import { useOutsideMenuClose } from '../../hooks/useOutsideMenuClose.js';
import '../../shared/styles/directory.css';

const countText = (n, one, many = `${one}s`) =>
  `${Number(n || 0).toLocaleString()} ${Number(n || 0) === 1 ? one : many}`;

export default function BatchesView({ onOpenBatch, onViewStudents, onNavigate }) {
  const [batches, setBatches] = useState([]);
  const [summary, setSummary] = useState({ totalBatches: 0, activeBatches: 0 });
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [branches, setBranches] = useState([]);
  const [courseLevels, setCourseLevels] = useState([]);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'archived'
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalMode, setModalMode] = useState(null); // null | 'create' | 'edit'
  const [editingBatch, setEditingBatch] = useState(null);
  const [assignmentBatch, setAssignmentBatch] = useState(null);
  const [openMenuId, setOpenMenuId] = useState(null);

  useOutsideMenuClose(openMenuId !== null, () => setOpenMenuId(null));

  useEffect(() => {
    Promise.all([batchesApi.getBranches(), batchesApi.getCourseLevels()])
      .then(([brRes, lvRes]) => {
        setBranches(brRes.branches || []);
        setCourseLevels(lvRes.levels || []);
      })
      .catch(() => {});
  }, []);

  const loadBatches = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await batchesApi.listBatches({
        search: debouncedSearch,
        status: statusFilter,
        page,
        limit: 10,
      });
      setBatches(data.batches || []);
      setSummary(data.summary || { totalBatches: 0, activeBatches: 0 });
      setPagination(data.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err.message || 'Failed to load batches');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, page]);

  useEffect(() => {
    loadBatches();
  }, [loadBatches]);

  const handleSaveBatch = async (payload) => {
    if (modalMode === 'edit' && editingBatch) {
      await batchesApi.updateBatch(editingBatch.id, payload);
    } else {
      await batchesApi.createBatch(payload);
    }
    setModalMode(null);
    setEditingBatch(null);
    loadBatches();
  };

  const totalCount = Number(summary.totalBatches || 0);
  const activeCount = Number(summary.activeBatches || 0);
  const inactiveCount = Math.max(0, totalCount - activeCount);

  const tabs = [
    { key: 'all', label: 'All', count: totalCount },
    { key: 'active', label: 'Active', count: activeCount },
    { key: 'archived', label: 'Inactive', count: inactiveCount },
  ];

  const from = pagination.total ? (pagination.page - 1) * pagination.limit + 1 : 0;
  const to = pagination.total ? from + batches.length - 1 : 0;

  return (
    <section className="ud">
      <header className="ud-head">
        <div>
          <h2 className="ud-title">Batches</h2>
          <p className="ud-sub">
            {countText(totalCount, 'batch', 'batches')} · {activeCount.toLocaleString()} active ·{' '}
            {inactiveCount.toLocaleString()} inactive
            {debouncedSearch && <> matching &ldquo;{debouncedSearch}&rdquo;</>}
          </p>
        </div>
        <button
          type="button"
          className="ud-create"
          onClick={() => {
            setEditingBatch(null);
            setModalMode('create');
          }}
        >
          <Layers3 size={16} /> Create batch
        </button>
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
                setPage(1);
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
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        {search && (
          <button
            type="button"
            className="ud-clear"
            onClick={() => {
              setSearch('');
              setPage(1);
            }}
          >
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
              <th scope="col">Teachers</th>
              <th scope="col">Status</th>
              <th scope="col">
                <span className="ud-sr">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {batches.map((b) => {
              const isActive = b.status !== 'archived';
              const studentCount = Number(b.student_count ?? 0);
              const teacherCount = Number(b.teacher_count ?? 0);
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
                          onClick={() => onOpenBatch?.(b.id)}
                        >
                          {b.name}
                        </button>
                        {b.branch_name && (
                          <span className="ud-email">{b.branch_name}</span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="ud-cell-batch">{countText(studentCount, 'student')}</td>
                  <td className="ud-cell-batch">
                    {teacherCount > 0 ? (
                      countText(teacherCount, 'teacher')
                    ) : (
                      <span className="ud-muted">None assigned</span>
                    )}
                  </td>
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
                              if (onViewStudents) onViewStudents(b.id);
                              else onOpenBatch?.(b.id);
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
                          <button
                            type="button"
                            className="ud-menu-item"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenuId(null);
                              setEditingBatch(b);
                              setModalMode('edit');
                            }}
                          >
                            <Pencil size={15} />
                            <span>Edit batch</span>
                          </button>
                          <button
                            type="button"
                            className="ud-menu-item"
                            role="menuitem"
                            onClick={() => {
                              setOpenMenuId(null);
                              setAssignmentBatch(b);
                            }}
                          >
                            <UserCog size={15} />
                            <span>Teacher assignments</span>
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

        {!batches.length && (
          <div className="ud-empty">
            <strong>
              {loading
                ? 'Loading batches…'
                : debouncedSearch
                  ? 'No batch matches that search'
                  : 'No batches yet'}
            </strong>
            <p>
              {loading
                ? 'One moment.'
                : debouncedSearch
                  ? 'Try a different batch name.'
                  : 'Create a batch to get started.'}
            </p>
          </div>
        )}
      </div>

      {pagination.totalPages > 1 && (
        <div className="ud-pager">
          <span>
            Showing {from}–{to} of {pagination.total} batches
          </span>
          <div className="ud-pager-btns">
            <button
              type="button"
              className="portal-btn-outline"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft size={14} /> Prev
            </button>
            <button
              type="button"
              className="portal-btn-outline"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      {modalMode && (
        <BatchFormModal
          open={Boolean(modalMode)}
          mode={modalMode}
          initialBatch={editingBatch}
          branches={branches}
          courseLevels={courseLevels}
          onClose={() => {
            setModalMode(null);
            setEditingBatch(null);
          }}
          onSubmit={handleSaveBatch}
        />
      )}

      {assignmentBatch && (
        <TeacherAssignmentsModal
          batch={assignmentBatch}
          onClose={() => setAssignmentBatch(null)}
          onChanged={loadBatches}
        />
      )}
    </section>
  );
}
