import React, { useEffect, useRef, useState } from 'react';
import { BatchesScreen } from './components/BatchesScreen.jsx';
import { SessionsScreen } from './components/SessionsScreen.jsx';
import { RosterScreen } from './components/RosterScreen.jsx';
import ResultDetail from '../results/components/ResultDetail.jsx';
import ResourceState from '../../components/ResourceState.jsx';
import { useAsyncResource } from '../../hooks/useAsyncResource.js';
import {
  loadResultBatches,
  loadResultSessions,
  loadOwnedResultSessions,
  loadRoster,
  loadResultDetail,
} from './api/examResultsApi.js';
import '../../shared/styles/performance.css';

export default function ExamResultsPage({ role = 'teacher' }) {
  const staff = role !== 'student';
  const [batch, setBatch] = useState(null);
  const [session, setSession] = useState(null);
  const [detail, setDetail] = useState(null);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState('');
  const request = useRef(0);
  useEffect(
    () => () => {
      request.current += 1;
    },
    []
  );
  const resource = useAsyncResource(
    () =>
      session
        ? loadRoster(session)
        : staff
          ? batch
            ? loadResultSessions(batch)
            : loadResultBatches()
          : loadOwnedResultSessions(),
    [staff, batch?.id, session?.id],
    !detail
  );
  const openDetail = async (chosen, student = null) => {
    const current = ++request.current;
    setOpening(true);
    setError('');
    try {
      const attempt = await loadResultDetail(chosen, student);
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
    apply();
    document.querySelector('.portal-main')?.scrollTo({ top: 0 });
  };
  if (detail)
    return (
      <ResultDetail
        attempt={detail}
        allowReview={!staff}
        staff={staff}
        onGraded={() => resource.reload?.()}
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
      {error && (
        <div className="perf-contract-note" role="alert">
          {error}
        </div>
      )}
      {opening && <p role="status">Loading result…</p>}
      <ResourceState resource={resource} noun="exam results" />
      {!resource.error &&
        !resource.loading &&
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
            batches={resource.data || []}
            loaded
            busy={opening}
            onOpen={(chosen) => reset(() => setBatch(chosen))}
          />
        ) : (
          <SessionsScreen
            key={batch?.id || 'own'}
            sessions={resource.data || []}
            staff={staff}
            loaded
            busy={opening}
            scope={batch ? { batchName: batch.name, batchId: batch.id } : {}}
            onBack={staff ? () => reset(() => setBatch(null)) : null}
            onOpen={(chosen) => (staff ? reset(() => setSession(chosen)) : openDetail(chosen))}
          />
        ))}
    </>
  );
}
