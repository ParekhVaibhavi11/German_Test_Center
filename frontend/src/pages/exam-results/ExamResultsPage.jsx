import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BatchesScreen } from './components/BatchesScreen.jsx';
import { SessionsScreen } from './components/SessionsScreen.jsx';
import { RosterScreen } from './components/RosterScreen.jsx';
import ResultDetail from '../results/components/ResultDetail.jsx';
import ResourceState from '../../components/ResourceState.jsx';
import { useAsyncResource } from '../../hooks/useAsyncResource.js';
import { useDebouncedSearch } from '../../hooks/useDebounce.js';
import { isAbortError } from '../../shared/api/errorHandler.js';
import {
  loadResultBatches,
  loadResultSessions,
  loadOwnedResultSessions,
  loadRoster,
  loadResultDetail,
} from './api/examResultsApi.js';
import '../../shared/styles/performance.css';

export default function ExamResultsPage({ role = 'teacher', studentName = '' }) {
  const staff = role !== 'student';
  const [batch, setBatch] = useState(null);
  const [session, setSession] = useState(null);
  const [detail, setDetail] = useState(null);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState('');
  const [serverPage, setServerPage] = useState(1);
  const [serverData, setServerData] = useState({
    rows: [],
    pagination: { page: 1, limit: 25, total: 0, totalPages: 1 },
  });
  const [serverLoading, setServerLoading] = useState(false);
  const [serverError, setServerError] = useState('');
  const [reloadToken, setReloadToken] = useState(0);
  const resetPage = useCallback(() => setServerPage(1), []);
  const {
    query: serverQuery,
    setQuery: setServerQuery,
    term: serverTerm,
    clear: clearServerSearch,
  } = useDebouncedSearch({ onCommit: resetPage });
  const request = useRef(0);
  useEffect(
    () => () => {
      request.current += 1;
    },
    []
  );

  const useServerDirectory = staff && !session && !detail;

  useEffect(() => {
    if (!useServerDirectory) return undefined;
    const controller = new AbortController();
    setServerLoading(true);
    setServerError('');
    const promise = batch
      ? loadResultSessions(
          batch,
          { search: serverTerm, page: serverPage, limit: 25 },
          { signal: controller.signal, skipCache: true }
        )
      : loadResultBatches(
          { search: serverTerm, page: serverPage, limit: 25 },
          { signal: controller.signal, skipCache: true }
        );
    promise
      .then((res) => {
        if (controller.signal.aborted) return;
        const rows = Array.isArray(res) ? res : res.rows || [];
        const pagination = Array.isArray(res)
          ? { page: 1, limit: 25, total: rows.length, totalPages: 1 }
          : res.pagination;
        setServerData({ rows, pagination });
      })
      .catch((err) => {
        if (!isAbortError(err) && !controller.signal.aborted) {
          setServerError(err.message || 'Failed to load exam results.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setServerLoading(false);
      });
    return () => controller.abort();
  }, [useServerDirectory, batch?.id, serverTerm, serverPage, reloadToken]);

  useEffect(() => {
    const tp = Math.max(1, Number(serverData.pagination?.totalPages || 1));
    if (serverPage > tp) setServerPage(tp);
  }, [serverData.pagination?.totalPages, serverPage]);

  const resource = useAsyncResource(
    () => (session ? loadRoster(session) : loadOwnedResultSessions()),
    [staff, batch?.id, session?.id],
    !detail && !useServerDirectory
  );
  const openDetail = async (chosen, student = null) => {
    const current = ++request.current;
    setOpening(true);
    setError('');
    try {
      const attempt = await loadResultDetail(chosen, student, { studentName });
      if (current === request.current) setDetail(attempt);
    } catch (failure) {
      if (current === request.current) setError(failure.message || 'Could not open this result.');
    } finally {
      if (current === request.current) setOpening(false);
    }
  };
  const reset = (apply) => {
    request.current += 1;
    setOpening(false);
    setError('');
    clearServerSearch();
    setServerPage(1);
    apply();
    document.querySelector('.portal-main')?.scrollTo({ top: 0 });
  };

  const serverProp = useServerDirectory
    ? {
        query: serverQuery,
        setQuery: setServerQuery,
        loading: serverLoading,
        pager: {
          total: serverData.pagination.total,
          pages: serverData.pagination.totalPages,
          page: serverData.pagination.page,
          onPage: setServerPage,
        },
      }
    : null;

  if (detail)
    return (
      <ResultDetail
        attempt={detail}
        allowReview={!staff}
        staff={staff}
        onGraded={() => {
          resource.reload?.();
          setReloadToken((n) => n + 1);
        }}
        backLabel={
          staff
            ? session?.title || session?.paper_name || detail?.paper_name || 'All students'
            : 'All exams'
        }
        onBack={() => reset(() => setDetail(null))}
      />
    );
  return (
    <>
      {(error || serverError) && (
        <div className="perf-contract-note" role="alert">
          {error || serverError}
        </div>
      )}
      {opening && <p role="status">Loading result…</p>}
      {!useServerDirectory && <ResourceState resource={resource} noun="exam results" />}
      {(useServerDirectory || (!resource.error && !resource.loading)) &&
        (session && staff ? (
          <RosterScreen
            session={{
              ...(resource.data?.session || session),
              batch_name:
                resource.data?.session?.batch_name || session.batch_name || batch?.name || '',
            }}
            students={resource.data?.students || []}
            busy={opening}
            onBack={() => reset(() => setSession(null))}
            onOpen={(student) => openDetail(session, student)}
          />
        ) : staff && !batch ? (
          <BatchesScreen
            batches={serverData.rows}
            loaded={!serverLoading}
            busy={opening}
            server={serverProp}
            onOpen={(chosen) => reset(() => setBatch(chosen))}
          />
        ) : (
          <SessionsScreen
            key={batch?.id || 'own'}
            sessions={staff ? serverData.rows : resource.data || []}
            staff={staff}
            loaded={staff ? !serverLoading : true}
            busy={opening}
            server={staff ? serverProp : null}
            scope={batch ? { batchName: batch.name, batchId: batch.id } : {}}
            onBack={staff ? () => reset(() => setBatch(null)) : null}
            onOpen={(chosen) => (staff ? reset(() => setSession(chosen)) : openDetail(chosen))}
          />
        ))}
    </>
  );
}
