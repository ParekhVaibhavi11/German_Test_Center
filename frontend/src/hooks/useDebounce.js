import { useCallback, useEffect, useState } from 'react';

export const DEFAULT_SEARCH_DEBOUNCE_MS = 500;

export function useDebounce(value, delay = DEFAULT_SEARCH_DEBOUNCE_MS) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

/**
 * Manages immediate input state (`query`) alongside a trimmed, debounced
 * search term (`term`) for server-backed lists, resetting pagination only when
 * the committed term changes.
 */
export function useDebouncedSearch({
  initialValue = '',
  delay = DEFAULT_SEARCH_DEBOUNCE_MS,
  onCommit,
} = {}) {
  const [query, setQuery] = useState(initialValue);
  const [term, setTerm] = useState(() => initialValue.trim());

  useEffect(() => {
    const nextTerm = query.trim();
    const timer = setTimeout(() => {
      setTerm((prev) => {
        if (prev !== nextTerm) {
          onCommit?.(nextTerm);
        }
        return nextTerm;
      });
    }, delay);
    return () => clearTimeout(timer);
  }, [query, delay, onCommit]);

  const clear = useCallback(() => {
    setQuery('');
    setTerm((prev) => {
      if (prev !== '') {
        onCommit?.('');
      }
      return '';
    });
  }, [onCommit]);

  return { query, setQuery, term, setTerm, clear };
}
