import { useCallback, useEffect, useState } from 'react';

// Runs an async function and tracks its loading, error and data states.
// It runs again whenever the function changes, so wrap functions with inputs in useCallback.
// keepPrevious leaves the old data visible while new data loads, which stops lists flickering.
export function useFetch(fetcher, { keepPrevious = false } = {}) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);

  // A result counts only if it belongs to the current request; otherwise we are still loading.
  const isLoading = result?.fetcher !== fetcher || result.attempt !== attempt;

  useEffect(() => {
    // Ignore an answer that arrives after the component has moved on.
    let isCurrent = true;
    const finish = (outcome) => {
      if (isCurrent) setResult({ fetcher, attempt, data: null, error: null, ...outcome });
    };
    fetcher().then(
      (data) => finish({ data }),
      (error) => finish({ error }),
    );
    return () => {
      isCurrent = false;
    };
  }, [fetcher, attempt]);

  const refetch = useCallback(() => setAttempt((count) => count + 1), []);

  // Replaces the data without a request, for example with the reply to an update.
  const setData = useCallback((next) => {
    setResult((current) => ({
      ...current,
      error: null,
      data: typeof next === 'function' ? next(current?.data) : next,
    }));
  }, []);

  return {
    data: isLoading && !keepPrevious ? null : (result?.data ?? null),
    error: isLoading ? null : result.error,
    isLoading,
    refetch,
    setData,
  };
}
