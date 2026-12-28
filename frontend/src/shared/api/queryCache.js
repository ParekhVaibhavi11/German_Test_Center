import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient();

function getTokenKey() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem('bff_token') : null;
  } catch {
    return null;
  }
}

export function cachedRead(path, fetcher) {
  if (/auth|attempts/.test(path)) return fetcher();
  return queryClient.fetchQuery({
    queryKey: [getTokenKey(), path],
    queryFn: fetcher,
    staleTime: /branches|levels/.test(path) ? 300000 : /sessions/.test(path) ? 20000 : 60000,
    retry: false,
  });
}

export function invalidateReads(path) {
  const group = /notifications/.test(path)
    ? /notifications/
    : /library|categories|upload/.test(path)
      ? /library|categories/
      : /sessions/.test(path)
        ? /sessions/
        : /attempts/.test(path)
          ? /attempts|results|sessions|analysis/
          : /users|batches|members/.test(path)
            ? /users|students|teachers|batches|library|notifications|sessions/
            : /auth/;
  return queryClient.invalidateQueries({
    predicate: (q) => group.test(String(q.queryKey?.[1] || '')),
  });
}
