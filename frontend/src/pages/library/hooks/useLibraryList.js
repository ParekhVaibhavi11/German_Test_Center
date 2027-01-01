import * as libraryApi from '../api/libraryApi.js';
import { useCallback, useEffect, useState } from 'react';
import { isAbortError } from '../../../shared/api/errorHandler.js';
import { useDebouncedSearch } from '../../../hooks/useDebounce.js';

const EMPTY_COUNTS = { all: 0, draft: 0, published: 0, archived: 0 };

export function useLibraryList({ initialTab = 'all' } = {}) {
  const [papers, setPapers] = useState([]);
  const [counts, setCounts] = useState(EMPTY_COUNTS);
  const [tab, setTabState] = useState(initialTab);
  const [levelFilter, setLevelFilterState] = useState('');
  const [categoryFilter, setCategoryFilterState] = useState('');
  const [usageFilter, setUsageFilterState] = useState('');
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
    async (signal) => {
      setLoading(true);
      setError('');
      try {
        const res = await libraryApi.fetchLibrary({
          params: {
            ...(debouncedSearch ? { search: debouncedSearch } : {}),
            ...(tab !== 'all' ? { status: tab } : {}),
            ...(levelFilter ? { level: levelFilter } : {}),
            ...(categoryFilter ? { type: categoryFilter } : {}),
            ...(usageFilter ? { usage: usageFilter } : {}),
            page,
            limit: pageSize,
          },
          signal,
          skipCache: true,
        });
        if (signal?.aborted) return;
        const rows = res.data || res.papers || [];
        setPapers(rows);
        setCounts(res.counts || EMPTY_COUNTS);
        setPagination(
          res.pagination || {
            page: 1,
            limit: pageSize,
            total: rows.length,
            totalPages: 1,
          }
        );
      } catch (err) {
        if (!isAbortError(err) && !signal?.aborted) {
          setError(err.message || 'Failed to load test library');
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [debouncedSearch, tab, levelFilter, categoryFilter, usageFilter, page, pageSize]
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load, reloadToken]);

  useEffect(() => {
    const totalPages = Math.max(1, Number(pagination.totalPages || 1));
    if (page > totalPages) setPage(totalPages);
  }, [pagination.totalPages, page]);

  const setTab = useCallback((next) => {
    setTabState(next);
    setPage(1);
  }, []);

  const setLevelFilter = useCallback((next) => {
    setLevelFilterState(next);
    setPage(1);
  }, []);

  const setCategoryFilter = useCallback((next) => {
    setCategoryFilterState(next);
    setPage(1);
  }, []);

  const setUsageFilter = useCallback((next) => {
    setUsageFilterState(next);
    setPage(1);
  }, []);

  const clearAllFilters = useCallback(() => {
    clearSearch();
    setLevelFilterState('');
    setCategoryFilterState('');
    setUsageFilterState('');
    setPage(1);
  }, [clearSearch]);

  const reload = useCallback(() => setReloadToken((n) => n + 1), []);

  return {
    papers,
    setPapers,
    counts,
    pagination,
    tab,
    setTab,
    search,
    setSearch,
    debouncedSearch,
    clearSearch,
    levelFilter,
    setLevelFilter,
    categoryFilter,
    setCategoryFilter,
    usageFilter,
    setUsageFilter,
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
