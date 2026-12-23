const BUFFER_TTL_MS = 5000;
const STORAGE_PREFIX = 'bff_get_buf:';
const inFlightGets = new Map();

function getTokenScope() {
  try {
    const token = localStorage.getItem('bff_token') || '';
    return token ? token.slice(-12) : 'anon';
  } catch {
    return 'anon';
  }
}

export function buildBufferKey(url) {
  return `${STORAGE_PREFIX}${getTokenScope()}:${url}`;
}

export function getBufferedGet(url) {
  const key = buildBufferKey(url);
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.ts !== 'number') {
      sessionStorage.removeItem(key);
      return null;
    }
    if (Date.now() - parsed.ts < BUFFER_TTL_MS) {
      return parsed.data;
    }
    sessionStorage.removeItem(key);
  } catch {
    // ignore storage/parse errors
  }
  return null;
}

export function setBufferedGet(url, data) {
  const key = buildBufferKey(url);
  try {
    sessionStorage.setItem(key, JSON.stringify({ ts: Date.now(), data }));
  } catch {
    // ignore quota errors
  }
}

export function clearRequestBuffer() {
  inFlightGets.clear();
  try {
    const toRemove = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith(STORAGE_PREFIX)) {
        toRemove.push(k);
      }
    }
    toRemove.forEach((k) => sessionStorage.removeItem(k));
  } catch {
    // ignore storage errors
  }
}

export function runWithInFlightDedupe(url, fetcher) {
  const key = buildBufferKey(url);
  if (inFlightGets.has(key)) {
    return inFlightGets.get(key);
  }
  const promise = Promise.resolve()
    .then(fetcher)
    .finally(() => {
      inFlightGets.delete(key);
    });
  inFlightGets.set(key, promise);
  return promise;
}
