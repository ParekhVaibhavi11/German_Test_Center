import React, { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  GraduationCap,
  Layers,
  Pencil,
  Plus,
  Search,
  Users,
  X,
} from 'lucide-react';
import { batchesApi } from '../../features/batches/api/batches.api.js';
import BatchFormModal from '../../features/batches/components/BatchFormModal.jsx';
import { useDebounce } from '../../hooks/useDebounce.js';

export default function BatchesView({ onOpenBatch }) {
  const [batches, setBatches] = useState([]);
  const [summary, setSummary] = useState({
    totalBatches: 0,
    activeBatches: 0,
    uniqueStudents: 0,
    uniqueTeachers: 0,
  });
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [branches, setBranches] = useState([]);
  const [courseLevels, setCourseLevels] = useState([]);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [branchFilter, setBranchFilter] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalMode, setModalMode] = useState(null); // null | 'create' | 'edit'
  const [editingBatch, setEditingBatch] = useState(null);
  const [archiveTarget, setArchiveTarget] = useState(null);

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
        branchId: branchFilter || undefined,
        level: levelFilter || undefined,
        status: statusFilter,
        page,
        limit: 10,
      });
      setBatches(data.batches || []);
      setSummary(
        data.summary || {
          totalBatches: 0,
          activeBatches: 0,
          uniqueStudents: 0,
          uniqueTeachers: 0,
        }
      );
      setPagination(data.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err.message || 'Failed to load batches');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, branchFilter, levelFilter, statusFilter, page]);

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

  const handleConfirmArchive = async () => {
    if (!archiveTarget) return;
    const nextStatus = archiveTarget.status === 'archived' ? 'active' : 'archived';
    try {
      await batchesApi.updateBatch(archiveTarget.id, { status: nextStatus });
      setArchiveTarget(null);
      loadBatches();
    } catch (err) {
      setError(err.message || 'Failed to update batch status');
      setArchiveTarget(null);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setBranchFilter('');
    setLevelFilter('');
    setStatusFilter('all');
    setPage(1);
  };

  const hasFilters = Boolean(search || branchFilter || levelFilter || statusFilter !== 'all');

  return (
    <div className="portal-panel">
      <div className="portal-page-header">
        <div className="portal-page-title-wrap">
          <div className="portal-page-icon">
            <Layers size={20} />
          </div>
          <div>
            <h1 className="portal-page-title">Batch Management</h1>
            <p className="portal-page-sub">
              Organize multi-level cohorts, branch assignments, schedules, and capacity
            </p>
          </div>
        </div>
        <button
          type="button"
          className="portal-btn-primary"
          onClick={() => {
            setEditingBatch(null);
            setModalMode('create');
          }}
        >
          <Plus size={15} />
          Create Batch
        </button>
      </div>

      {/* Summary KPI Cards */}
      <div className="portal-kpi-grid portal-kpi-grid-4" style={{ marginBottom: 18 }}>
        <div className="portal-kpi-card tint-info">
          <div className="portal-kpi-row">
            <div className="portal-kpi-icon">
              <Layers size={20} />
            </div>
            <div>
              <div className="portal-kpi-label">Total Batches</div>
              <div className="portal-kpi-value">{summary.totalBatches}</div>
            </div>
          </div>
        </div>
        <div className="portal-kpi-card tint-approved">
          <div className="portal-kpi-row">
            <div className="portal-kpi-icon">
              <CheckCircle2 size={20} />
            </div>
            <div>
              <div className="portal-kpi-label">Active Batches</div>
              <div className="portal-kpi-value">{summary.activeBatches}</div>
            </div>
          </div>
        </div>
        <div className="portal-kpi-card tint-purple">
          <div className="portal-kpi-row">
            <div className="portal-kpi-icon">
              <Users size={20} />
            </div>
            <div>
              <div className="portal-kpi-label">Unique Students</div>
              <div className="portal-kpi-value">{summary.uniqueStudents}</div>
            </div>
          </div>
        </div>
        <div className="portal-kpi-card tint-pending">
          <div className="portal-kpi-row">
            <div className="portal-kpi-icon">
              <GraduationCap size={20} />
            </div>
            <div>
              <div className="portal-kpi-label">Unique Teachers</div>
              <div className="portal-kpi-value">{summary.uniqueTeachers}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filters Toolbar */}
      <div className="portal-toolbar" style={{ marginBottom: 16 }}>
        <div className="portal-header-search" style={{ flex: '1 1 260px', maxWidth: 360 }}>
          <Search size={14} className="portal-header-search-icon" />
          <input
            type="text"
            className="portal-header-search-input"
            style={{ width: '100%', paddingRight: 28 }}
            placeholder="Search batch, branch, or timing..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          {search && (
            <button
              type="button"
              className="portal-search-clear"
              onClick={() => {
                setSearch('');
                setPage(1);
              }}
              aria-label="Clear search"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <select
          className="portal-select"
          value={branchFilter}
          onChange={(e) => {
            setBranchFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Branches</option>
          {branches.map((br) => (
            <option key={br.id} value={br.id}>
              {br.name}
            </option>
          ))}
        </select>

        <select
          className="portal-select"
          value={levelFilter}
          onChange={(e) => {
            setLevelFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Course Levels</option>
          {courseLevels.map((lvl) => (
            <option key={lvl} value={lvl}>
              {lvl}
            </option>
          ))}
        </select>

        <select
          className="portal-select"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="archived">Archived</option>
        </select>

        {hasFilters && (
          <button type="button" className="portal-btn-outline" onClick={resetFilters}>
            Clear
          </button>
        )}
      </div>

      {error && <div className="portal-alert-error" style={{ marginBottom: 14 }}>{error}</div>}

      {/* Batches Table */}
      <div className="portal-table-wrap">
        <table className="portal-table">
          <thead>
            <tr>
              <th style={{ width: 42 }}>#</th>
              <th>Batch Name</th>
              <th>Branch</th>
              <th>Course Levels</th>
              <th>Students</th>
              <th>Teachers</th>
              <th>Status</th>
              <th style={{ width: 115 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>
                  Loading batches...
                </td>
              </tr>
            ) : batches.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
                  No batches found matching your filters.
                </td>
              </tr>
            ) : (
              batches.map((b, idx) => {
                const levels =
                  Array.isArray(b.enabled_levels) && b.enabled_levels.length > 0
                    ? b.enabled_levels
                    : b.level
                      ? [b.level]
                      : [];
                return (
                  <tr key={b.id}>
                    <td style={{ color: 'var(--text-muted)', fontWeight: 600 }}>{idx + 1}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => onOpenBatch?.(b.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          color: 'var(--accent-blue)',
                          fontWeight: 700,
                          fontSize: '0.92rem',
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        {b.name}
                      </button>
                      {b.timing && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 3 }}>
                          <Calendar size={12} />
                          <span>{b.timing}</span>
                        </div>
                      )}
                    </td>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.84rem' }}>
                        <Building2 size={14} color="var(--text-muted)" />
                        {b.branch_name || 'Unassigned'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {levels.map((lvl) => (
                          <span key={lvl} className="portal-badge indigo">
                            {lvl}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <span style={{ fontWeight: 600 }}>{b.student_count ?? 0}</span>
                      {b.capacity ? (
                        <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}> / {b.capacity}</span>
                      ) : null}
                    </td>
                    <td>
                      <span style={{ fontWeight: 600 }}>{b.teacher_count ?? 0}</span>
                    </td>
                    <td>
                      <span className={`portal-badge ${b.status === 'archived' ? 'gray' : 'green'}`}>
                        <span className="portal-status-dot" />
                        {b.status === 'archived' ? 'Archived' : 'Active'}
                      </span>
                    </td>
                    <td>
                      <div className="portal-row-actions">
                        <button
                          type="button"
                          className="portal-action-icon-btn"
                          title="View Batch"
                          aria-label={`View ${b.name}`}
                          onClick={() => onOpenBatch?.(b.id)}
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          type="button"
                          className="portal-action-icon-btn"
                          title="Edit Batch"
                          aria-label={`Edit ${b.name}`}
                          onClick={() => {
                            setEditingBatch(b);
                            setModalMode('edit');
                          }}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="portal-action-icon-btn"
                          title={b.status === 'archived' ? 'Restore Batch' : 'Archive Batch'}
                          aria-label={b.status === 'archived' ? `Restore ${b.name}` : `Archive ${b.name}`}
                          onClick={() => setArchiveTarget(b)}
                        >
                          {b.status === 'archived' ? <ArchiveRestore size={13} /> : <Archive size={13} />}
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

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: 14,
            fontSize: '0.84rem',
            color: 'var(--text-secondary)',
          }}
        >
          <span>
            Showing page {pagination.page} of {pagination.totalPages} ({pagination.total} batches)
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="portal-btn-outline"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft size={14} />
              Previous
            </button>
            <button
              type="button"
              className="portal-btn-outline"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      <BatchFormModal
        open={Boolean(modalMode)}
        mode={modalMode || 'create'}
        initialBatch={editingBatch}
        branches={branches}
        courseLevels={courseLevels}
        onClose={() => {
          setModalMode(null);
          setEditingBatch(null);
        }}
        onSubmit={handleSaveBatch}
      />

      {archiveTarget && (
        <div className="portal-modal-backdrop" onClick={() => setArchiveTarget(null)}>
          <div className="portal-modal" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0 }}>
              {archiveTarget.status === 'archived' ? 'Restore Batch' : 'Archive Batch'}
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.5 }}>
              {archiveTarget.status === 'archived'
                ? `Restore "${archiveTarget.name}" to Active status?`
                : `Archive "${archiveTarget.name}"? Existing exam attempts, results, and audit history will be preserved.`}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
              <button type="button" className="portal-btn-outline" onClick={() => setArchiveTarget(null)}>
                Cancel
              </button>
              <button type="button" className="portal-btn-primary" onClick={handleConfirmArchive}>
                {archiveTarget.status === 'archived' ? 'Yes, Restore' : 'Yes, Archive'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
