import { useCallback, useEffect, useRef, useState } from 'react';

// Ignore superseded requests so changing a batch never displays another batch's data.
export function useAsyncResource(load, dependencies = [], enabled = true) {
  const key = JSON.stringify([...dependencies, enabled]);
  const [state, setState] = useState({ key, data: null, loading: enabled, error: '' });
  const generation = useRef(0);
  const loader = useRef(load);
  loader.current = load;
  const reload = useCallback(async () => {
    const current = ++generation.current;
    if (!enabled) {
      setState({ key, data: null, loading: false, error: '' });
      return;
    }
    setState({ key, data: null, loading: true, error: '' });
    try {
      const data = await loader.current();
      if (current === generation.current) setState({ key, data, loading: false, error: '' });
    } catch (error) {
      if (current === generation.current)
        setState({
          key,
          data: null,
          loading: false,
          error: error.response?.data?.error || error.message || 'Could not load this page.',
        });
    }
  }, [...dependencies, enabled]);
  useEffect(() => {
    reload();
    window.addEventListener('focus', reload);
    return () => {
      generation.current += 1;
      window.removeEventListener('focus', reload);
    };
  }, [reload]);
  return {
    data: state.key === key ? state.data : null,
    loading: enabled && (state.key !== key || state.loading),
    error: state.key === key ? state.error : '',
    reload,
  };
}
