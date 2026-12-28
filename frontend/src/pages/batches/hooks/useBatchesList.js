import { useCallback, useEffect, useState } from 'react';
import { batchesApi } from '../api/batchesApi.js';
import { isAbortError } from '../../../shared/api/errorHandler.js';
import { useDebouncedSearch } from '../../../hooks/useDebounce.js';

/**
 * Server-backed batches list hook with 300ms search debounce,
 * AbortController cancellation, and page reset on committed search change.
 */
export function useBatchesList() {
  const [batches, setBatches] = useState([]);
  const [summary, setSummary] = useState({ totalBatches: 0, activeBatches: 0 });
  const [pageSize, setPageSize] = useState(25);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'archived'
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
    async (signal) => {
      setLoading(true);
      setError('');
      try {
        const data = await batchesApi.listBatches(
          {
            search: debouncedSearch,
            status: statusFilter,
            page,
            limit: pageSize,
          },
          { signal, skipCache: true }
        );
        if (signal?.aborted) return;
        setBatches(data.batches || []);
        setSummary(data.summary || { totalBatches: 0, activeBatches: 0 });
        setPagination(
          data.pagination || { page: 1, limit: pageSize, total: 0, totalPages: 1 }
        );
      } catch (err) {
        if (!isAbortError(err) && !signal?.aborted) {
          setError(err.message || 'Failed to load batches');
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [debouncedSearch, statusFilter, page, pageSize]
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => {
      controller.abort();
    };
  }, [load, reloadToken]);

  useEffect(() => {
    const totalPages = Math.max(1, Number(pagination.totalPages || 1));
    if (page > totalPages) setPage(totalPages);
  }, [pagination.totalPages, page]);

  const reload = useCallback(() => setReloadToken((n) => n + 1), []);

  return {
    batches,
    summary,
    pagination,
    search,
    setSearch,
    debouncedSearch,
    clearSearch,
    statusFilter,
    setStatusFilter,
    page,
    setPage,
    pageSize,
    setPageSize,
    loading,
    error,
    reload,
  };
}
