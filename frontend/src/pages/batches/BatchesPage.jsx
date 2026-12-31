import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Layers,
  Layers3,
  Pencil,
  Trash2,
  UserCog,
  Users2,
} from 'lucide-react';
import { batchesApi } from './api/batchesApi.js';
import { useBatchesList } from './hooks/useBatchesList.js';
import BatchFormModal from './components/BatchFormModal.jsx';
import TeacherAssignmentsModal from './components/TeacherAssignmentsModal.jsx';
import Modal from '../../components/common/Modal.jsx';
import {
  DirectorySearch,
  DirectoryTabs,
  RowMenu,
  Pagination,
  countText,
} from '../../components/DirectoryUI.jsx';

export default function BatchesView({ onOpenBatch, onViewStudents, onNavigate }) {
  const {
    batches,
    summary,
    pagination,
    search,
    setSearch,
    debouncedSearch,
    clearSearch,
    statusFilter,
    setStatusFilter,
    setPage,
    pageSize,
    setPageSize,
    loading,
    error,
    reload,
  } = useBatchesList();

  const [branches, setBranches] = useState([]);
  const [courseLevels, setCourseLevels] = useState([]);
  const [modalMode, setModalMode] = useState(null); // null | 'create' | 'edit'
  const [editingBatch, setEditingBatch] = useState(null);
  const [assignmentBatch, setAssignmentBatch] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    Promise.all([batchesApi.getBranches(), batchesApi.getCourseLevels()])
      .then(([brRes, lvRes]) => {
        setBranches(brRes.branches || []);
        setCourseLevels(lvRes.levels || []);
      })
      .catch(() => {});
  }, []);

  const handleSaveBatch = async (payload) => {
    if (modalMode === 'edit' && editingBatch) {
      await batchesApi.updateBatch(editingBatch.id, payload);
    } else {
      await batchesApi.createBatch(payload);
    }
    setModalMode(null);
    setEditingBatch(null);
    reload();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await batchesApi.deleteBatch(deleteTarget.id);
      setDeleteTarget(null);
      reload();
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete batch');
    } finally {
      setDeleting(false);
    }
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

      <DirectoryTabs
        tabs={tabs}
        current={statusFilter}
        counts={Object.fromEntries(tabs.map((t) => [t.key, t.count]))}
        onPick={(next) => {
          setStatusFilter(next);
          setPage(1);
        }}
        ariaLabel="Filter batches by status"
      />

      <div className="ud-filters">
        <DirectorySearch
          value={search}
          onChange={setSearch}
          placeholder="Search batches"
        />
        {search && (
          <button
            type="button"
            className="ud-clear"
            onClick={clearSearch}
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
                        {b.branch_name && <span className="ud-email">{b.branch_name}</span>}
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
                    <RowMenu
                      label={b.name}
                      items={[
                        {
                          key: 'students',
                          label: 'View students',
                          icon: <Users2 size={15} />,
                          onPick: () =>
                            onViewStudents ? onViewStudents(b.id) : onOpenBatch?.(b.id),
                        },
                        {
                          key: 'analytics',
                          label: 'Analytics',
                          icon: <BarChart3 size={15} />,
                          onPick: () =>
                            onNavigate?.('analysis', { batchId: b.id, batchName: b.name }),
                        },
                        {
                          key: 'edit',
                          label: 'Edit batch',
                          icon: <Pencil size={15} />,
                          onPick: () => {
                            setEditingBatch(b);
                            setModalMode('edit');
                          },
                        },
                        {
                          key: 'teachers',
                          label: 'Teacher assignments',
                          icon: <UserCog size={15} />,
                          onPick: () => setAssignmentBatch(b),
                        },
                        {
                          key: 'delete',
                          label: 'Delete batch',
                          icon: <Trash2 size={15} />,
                          danger: true,
                          onPick: () => {
                            setDeleteError('');
                            setDeleteTarget(b);
                          },
                        },
                      ]}
                    />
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

      <Pagination
        page={pagination.page}
        pages={pagination.totalPages}
        pageSize={pageSize}
        total={pagination.total}
        from={from}
        to={to}
        noun="batches"
        loading={loading}
        onPage={setPage}
        onPageSize={(size) => {
          setPageSize(size);
          setPage(1);
        }}
      />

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
          onChanged={reload}
        />
      )}

      <Modal
        open={Boolean(deleteTarget)}
        portal
        title="Delete batch?"
        onClose={deleting ? undefined : () => setDeleteTarget(null)}
      >
        {deleteTarget && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Are you sure you want to permanently delete{' '}
              <strong>{deleteTarget.name}</strong>?
              {(Number(deleteTarget.student_count || 0) > 0 ||
                Number(deleteTarget.teacher_count || 0) > 0) && (
                <>
                  {' '}
                  All assigned{' '}
                  {countText(Number(deleteTarget.student_count || 0), 'student')} and{' '}
                  {countText(Number(deleteTarget.teacher_count || 0), 'teacher')} will be
                  removed from this batch.
                </>
              )}{' '}
              Schedules and scheduled exam sessions for this batch will also be removed.
            </p>
            {deleteError && <div className="portal-alert-error">{deleteError}</div>}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="portal-btn-outline"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="portal-btn-danger"
                disabled={deleting}
                onClick={handleConfirmDelete}
              >
                {deleting ? 'Deleting…' : 'Delete batch'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
