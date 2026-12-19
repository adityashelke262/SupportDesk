import { useCallback, useEffect, useState } from 'react';

const INITIAL = { data: null, error: null, isLoading: true };

// Runs an async function on mount and tracks its loading, error and data states.
// The function must be stable: define it outside the component or wrap it in useCallback.
export function useFetch(fetcher) {
  const [state, setState] = useState(INITIAL);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // Ignore an answer that arrives after the component has moved on.
    let isCurrent = true;
    fetcher().then(
      (data) => isCurrent && setState({ data, error: null, isLoading: false }),
      (error) => isCurrent && setState({ data: null, error, isLoading: false }),
    );
    return () => {
      isCurrent = false;
    };
  }, [fetcher, attempt]);

  const refetch = useCallback(() => {
    setState(INITIAL);
    setAttempt((count) => count + 1);
  }, []);

  return { ...state, refetch };
}
