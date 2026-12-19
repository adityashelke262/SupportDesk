import { useState } from 'react';

// Wraps a button action: prevents double clicks and keeps the error for display.
export function useAction(action) {
  const [error, setError] = useState(null);
  const [isPending, setIsPending] = useState(false);

  async function run(...args) {
    if (isPending) return;
    setError(null);
    setIsPending(true);
    try {
      await action(...args);
    } catch (err) {
      setError(err);
    } finally {
      setIsPending(false);
    }
  }

  return { run, error, isPending };
}
