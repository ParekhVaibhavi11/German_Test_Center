import { useMemo } from 'react';
import { useAsyncResource } from '../../../hooks/useAsyncResource.js';
import { fetchPracticeHistory } from '../api/historyApi.js';
import { groupPracticeAttempts } from '../utils/historyModel.js';

export function usePracticeSummary(studentId) {
  const resource = useAsyncResource(
    () => fetchPracticeHistory(studentId),
    [studentId]
  );

  const attempts = resource.data?.attempts || [];
  const groups = useMemo(() => groupPracticeAttempts(attempts), [attempts]);

  return {
    attempts,
    groups,
    loading: resource.loading,
    error: resource.error,
    reload: resource.reload,
  };
}
