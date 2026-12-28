import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../../shared/api/client.js';
import { isAbortError } from '../../../shared/api/errorHandler.js';
import { useDebouncedSearch } from '../../../hooks/useDebounce.js';

const EMPTY_COUNTS = {
  total: 0,
  pending: 0,
  approved: 0,
  rejected: 0,
  students: 0,
  teachers: 0,
  admins: 0,
};

const REFRESH_EVERY_MS = 20000;

export function useUsersList({ refreshKey, initialTab = 'all', initialBatchId = '' }) {
  const [users, setUsers] = useState([]);
  const [counts, setCounts] = useState(EMPTY_COUNTS);
  const [onlineCount, setOnlineCount] = useState(0);
  const [tab, setTabState] = useState(initialTab);
  const [courseFilter, setCourseFilterState] = useState('all');
  const [statusFilter, setStatusFilterState] = useState('all');
  const [batchFilter, setBatchFilterState] = useState(
    initialBatchId ? String(initialBatchId) : ''
  );
  const [sortConfig, setSortConfigState] = useState({ key: 'created_at', dir: 'desc' });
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

  const resetPage = useCallback(() => setPage(1), []);
  const {
    query: search,
    setQuery: setSearch,
    term: debouncedSearch,
    clear: clearSearch,
  } = useDebouncedSearch({ onCommit: resetPage });

  const load = useCallback(
    async (signal, quiet = false) => {
      if (!quiet) {
        setLoading(true);
        setError('');
      }
      try {
        const res = await apiRequest('/admin/users', {
          params: {
            ...(debouncedSearch ? { search: debouncedSearch } : {}),
            ...(tab !== 'all' ? { tab } : {}),
            ...(courseFilter !== 'all' ? { courseLevel: courseFilter } : {}),
            ...(statusFilter !== 'all' ? { status: statusFilter } : {}),
            ...(batchFilter ? { batchId: batchFilter } : {}),
            sortBy: sortConfig.key,
            sortDir: sortConfig.dir,
            page,
            limit: pageSize,
          },
          signal,
          skipCache: true,
        });
        if (signal?.aborted) return;
        const rows = res.data || res.users || [];
        setUsers(rows);
        setCounts(res.counts || EMPTY_COUNTS);
        setOnlineCount(Number(res.onlineCount ?? rows.filter((u) => u.is_online).length));
        setPagination(
          res.pagination || {
            page: 1,
            limit: pageSize,
            total: rows.length,
            totalPages: 1,
          }
        );
        if (quiet) setError('');
      } catch (err) {
        if (!isAbortError(err) && !signal?.aborted && !quiet) {
          setError(err.message || 'Failed to load users');
        }
      } finally {
        if (!signal?.aborted && !quiet) {
          setLoading(false);
        }
      }
    },
    [debouncedSearch, tab, courseFilter, statusFilter, batchFilter, sortConfig, page, pageSize]
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    const quietRefresh = () => {
      if (document.visibilityState === 'visible') load(controller.signal, true);
    };
    const timer = setInterval(quietRefresh, REFRESH_EVERY_MS);
    document.addEventListener('visibilitychange', quietRefresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', quietRefresh);
      controller.abort();
    };
  }, [load, refreshKey, reloadToken]);

  useEffect(() => {
    const totalPages = Math.max(1, Number(pagination.totalPages || 1));
    if (page > totalPages) setPage(totalPages);
  }, [pagination.totalPages, page]);

  const setTab = useCallback((next) => {
    setTabState(next);
    setPage(1);
  }, []);

  const setCourseFilter = useCallback((next) => {
    setCourseFilterState(next);
    setPage(1);
  }, []);

  const setStatusFilter = useCallback((next) => {
    setStatusFilterState(next);
    setPage(1);
  }, []);

  const setBatchFilter = useCallback((next) => {
    setBatchFilterState(next);
    setPage(1);
  }, []);

  const toggleSort = useCallback((key) => {
    setSortConfigState((prev) =>
      prev.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }
    );
    setPage(1);
  }, []);

  const clearAllFilters = useCallback(() => {
    clearSearch();
    setCourseFilterState('all');
    setStatusFilterState('all');
    setBatchFilterState('');
    setPage(1);
  }, [clearSearch]);

  const reload = useCallback(() => setReloadToken((n) => n + 1), []);

  return {
    users,
    setUsers,
    counts,
    onlineCount,
    pagination,
    tab,
    setTab,
    search,
    setSearch,
    debouncedSearch,
    clearSearch,
    courseFilter,
    setCourseFilter,
    statusFilter,
    setStatusFilter,
    batchFilter,
    setBatchFilter,
    sortConfig,
    toggleSort,
    page,
    setPage,
    pageSize,
    setPageSize,
    loading,
    error,
    clearAllFilters,
    reload,
  };
}
