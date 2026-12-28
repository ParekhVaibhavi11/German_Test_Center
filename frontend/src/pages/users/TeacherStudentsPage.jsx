import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3, FileSpreadsheet, UserPlus } from 'lucide-react';
import { apiRequest } from '../../shared/api/client.js';
import { isAbortError } from '../../shared/api/errorHandler.js';
import { useDebouncedSearch } from '../../hooks/useDebounce.js';
import { DirectorySearch, Pagination, RowMenu, countText } from '../../components/DirectoryUI.jsx';
import CreateUserModal from '../../features/users/components/CreateUserModal.jsx';
import { exportToCsv } from '../../utils/exportCsv.js';
import { formatRelativeActivity } from '../../utils/formatters.js';
import { STATUS_OPTIONS, formatUserRole, userStatusMeta } from './constants.js';
import '../../shared/styles/directory.css';

const TEACHER_STATUS_OPTIONS = [
  ...STATUS_OPTIONS,
  { value: 'online', label: 'Online now' },
];

function getInitials(name = '') {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || 'S'
  );
}

export default function TeacherStudentsPage({ initialBatchId = '', onNavigate }) {
  const [batchId, setBatchId] = useState(initialBatchId);
  const [statusFilter, setStatusFilter] = useState('all');
  const [batches, setBatches] = useState([]);
  const [students, setStudents] = useState([]);
  const [onlineCount, setOnlineCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 25,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadToken, setReloadToken] = useState(0);
  const [showCreate, setShowCreate] = useState(false);

  const resetPage = useCallback(() => setPage(1), []);
  const {
    query: search,
    setQuery: setSearch,
    term: debouncedSearch,
    clear: clearSearch,
  } = useDebouncedSearch({ onCommit: resetPage });

  useEffect(() => {
    setBatchId(initialBatchId);
    setPage(1);
  }, [initialBatchId]);

  useEffect(() => {
    apiRequest('/teacher/batches')
      .then((res) => setBatches(res.batches || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const fetchStudents = (quiet = false) => {
      if (!quiet) {
        setLoading(true);
        setError('');
      }
      apiRequest('/teacher/students', {
        params: {
          ...(batchId ? { batchId } : {}),
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
          page,
          limit: pageSize,
        },
        signal: controller.signal,
        skipCache: true,
      })
        .then((res) => {
          if (controller.signal.aborted) return;
          const rows = res.data || res.students || [];
          setStudents(rows);
          setOnlineCount(Number(res.onlineCount ?? rows.filter((s) => s.is_online).length));
          setPagination(
            res.pagination || { page: 1, limit: pageSize, total: rows.length, totalPages: 1 }
          );
          if (quiet) setError('');
        })
        .catch((err) => {
          if (!isAbortError(err) && !controller.signal.aborted && !quiet) {
            setError(err.message || 'Failed to load students');
          }
        })
        .finally(() => {
          if (!controller.signal.aborted && !quiet) setLoading(false);
        });
    };

    fetchStudents(false);
    const quietRefresh = () => {
      if (document.visibilityState === 'visible') fetchStudents(true);
    };
    const timer = setInterval(quietRefresh, 20000);
    document.addEventListener('visibilitychange', quietRefresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', quietRefresh);
      controller.abort();
    };
  }, [batchId, debouncedSearch, page, pageSize, reloadToken]);

  useEffect(() => {
    const totalPages = Math.max(1, Number(pagination.totalPages || 1));
    if (page > totalPages) setPage(totalPages);
  }, [pagination.totalPages, page]);

  const visibleStudents = useMemo(() => {
    if (statusFilter === 'all') return students;
    if (statusFilter === 'online') return students.filter((s) => Boolean(s.is_online));
    return students.filter((s) => s.status === statusFilter);
  }, [students, statusFilter]);

  const hasFilters = Boolean(search.trim() || batchId || statusFilter !== 'all');
  const current = pagination.page;
  const pages = pagination.totalPages;
  const total = statusFilter === 'all' ? pagination.total : visibleStudents.length;
  const from = total ? (current - 1) * pagination.limit + 1 : 0;
  const to = total ? from + visibleStudents.length - 1 : 0;

  const handleExport = () => {
    const filename = `Students_Directory_${new Date().toISOString().slice(0, 10)}`;
    const headers = [
      { label: 'Name', value: (s) => s.name || s.username || '' },
      { label: 'Username', value: (s) => s.username || '' },
      { label: 'Email', value: (s) => s.email || '' },
      { label: 'Role', value: (s) => formatUserRole({ role: 'student', status: s.status }) },
      { label: 'Batch', value: (s) => (s.batches || []).map((b) => b.name).join(', ') },
      { label: 'Status', value: (s) => userStatusMeta(s.status).label },
      {
        label: 'Last Activity',
        value: (s) => (s.is_online ? 'Online now' : formatRelativeActivity(s.last_activity_at)),
      },
    ];
    exportToCsv(filename, headers, visibleStudents);
  };

  return (
    <section className="ud">
      <header className="ud-head">
        <div>
          <h2 className="ud-title">Students</h2>
          <p className="ud-sub">
            {countText(total, 'student')} · Your assigned batches ·{' '}
            <span className="ud-online-count">{onlineCount} online now</span>
            {hasFilters && <> matching the current filters</>}
          </p>
        </div>
        <div className="ud-head-actions">
          <button
            type="button"
            className="ud-secondary-btn"
            disabled={loading || !visibleStudents.length}
            onClick={handleExport}
            title="Download Students Directory as Excel CSV"
          >
            <FileSpreadsheet size={16} /> Export to Excel
          </button>
          <button
            type="button"
            className="ud-create"
            onClick={() => setShowCreate(true)}
          >
            <UserPlus size={16} /> Create user
          </button>
        </div>
      </header>

      <div className="ud-filters">
        <DirectorySearch value={search} onChange={setSearch} placeholder="Search name or email" />
        <span className="ud-filter-label">Students of your batches</span>
        <label className="ud-filter-label">
          <span>Batch</span>
          <select
            className="ud-select"
            aria-label="Batch"
            value={batchId}
            onChange={(event) => {
              setBatchId(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All batches</option>
            {batches.map((batch) => (
              <option key={batch.id} value={String(batch.id)}>
                {batch.name}
              </option>
            ))}
          </select>
        </label>
        <label className="ud-filter-label">
          <span>Status</span>
          <select
            className="ud-select"
            aria-label="Status"
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
          >
            {TEACHER_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
        {hasFilters && (
          <button
            type="button"
            className="ud-clear"
            onClick={() => {
              clearSearch();
              setBatchId('');
              setStatusFilter('all');
              setPage(1);
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      {error ? (
        <div className="ud-error" role="alert">
          {error}{' '}
          <button
            type="button"
            className="link-button"
            onClick={() => setReloadToken((n) => n + 1)}
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="ud-table-wrap">
          <table className="ud-table">
            <thead>
              <tr>
                <th scope="col">User</th>
                <th scope="col">Role</th>
                <th scope="col">Batch</th>
                <th scope="col">Status</th>
                <th scope="col">Last activity</th>
                <th scope="col">
                  <span className="ud-sr">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visibleStudents.map((student) => {
                const status = userStatusMeta(student.status);
                const batchLabel = (student.batches || []).map((b) => b.name).join(', ');
                const displayName = student.name || student.username || 'Student';
                return (
                  <tr key={student.id} className="ud-row">
                    <td>
                      <div className="ud-cell-user">
                        <span
                          className={`ud-avatar is-circle${student.is_online ? ' is-online' : ''}`}
                          aria-hidden="true"
                        >
                          {getInitials(displayName)}
                        </span>
                        <div className="ud-identity">
                          <span className="ud-name">{displayName}</span>
                          <span className="ud-email">{student.email}</span>
                        </div>
                      </div>
                    </td>
                    <td className="ud-cell-batch">
                      {formatUserRole({ role: 'student', status: student.status })}
                    </td>
                    <td className="ud-cell-batch">
                      {batchLabel || <span className="ud-muted">—</span>}
                    </td>
                    <td>
                      <span className={`ud-status ${status.cls}`}>{status.label}</span>
                    </td>
                    <td className="ud-cell-batch">
                      {student.is_online ? (
                        <span className="ud-online">Online now</span>
                      ) : (
                        formatRelativeActivity(student.last_activity_at)
                      )}
                    </td>
                    <td className="ud-cell-actions">
                      <RowMenu
                        label={displayName}
                        items={[
                          onNavigate && {
                            key: 'performance',
                            label: 'Performance',
                            icon: <BarChart3 size={15} />,
                            onPick: () =>
                              onNavigate('analysis', {
                                studentId: String(student.id),
                                studentName: displayName,
                                batchId: batchId || '',
                              }),
                          },
                        ]}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {!visibleStudents.length && (
            <div className="ud-empty">
              <strong>
                {loading
                  ? 'Loading students…'
                  : hasFilters
                    ? 'No student matches those filters'
                    : 'No students yet'}
              </strong>
              <p>
                {loading
                  ? 'One moment.'
                  : hasFilters
                    ? 'Try clearing or adjusting your search and filters.'
                    : 'Students enrolled in your assigned batches appear here.'}
              </p>
            </div>
          )}
        </div>
      )}

      <Pagination
        page={current}
        pages={pages}
        pageSize={pageSize}
        total={total}
        from={from}
        to={to}
        noun="students"
        loading={loading}
        onPage={setPage}
        onPageSize={(value) => {
          setPageSize(value);
          setPage(1);
        }}
      />

      <CreateUserModal
        isOpen={showCreate}
        mode="teacher"
        batches={batches}
        defaultBatchId={batchId}
        onClose={() => setShowCreate(false)}
        onSuccess={() => setReloadToken((n) => n + 1)}
      />
    </section>
  );
}
