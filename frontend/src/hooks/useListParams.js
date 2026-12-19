import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

const MAX_PAGE = 10_000;

export const isOneOf = (values) => (value) => values.includes(value);
export const isObjectId = (value) => /^[a-f\d]{24}$/i.test(value);

// Keeps filters and the page number in the address, so refresh, back and shared links all work.
// `allowed` maps each filter to a check. Anything else in the address is ignored.
// Define it outside the component so that it stays the same between renders.
export function useListParams(allowed) {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo(() => {
    // hasOwn matters: every object also inherits names such as "constructor" and "__proto__".
    const entries = [...searchParams].filter(
      ([name, value]) => Object.hasOwn(allowed, name) && allowed[name](value),
    );
    return Object.fromEntries(entries);
  }, [searchParams, allowed]);

  const requested = Number.parseInt(searchParams.get('page'), 10) || 1;
  const page = Math.min(MAX_PAGE, Math.max(1, requested));
  const params = useMemo(() => ({ ...filters, page }), [filters, page]);

  const setFilter = useCallback(
    (name, value) => {
      const next = { ...filters, [name]: value };
      if (!value) delete next[name];
      // The page is left out on purpose: a new filter always starts at page 1.
      setSearchParams(next);
    },
    [filters, setSearchParams],
  );

  return {
    params,
    filters,
    hasFilters: Object.keys(filters).length > 0,
    setFilter,
    setPage: (next) => setSearchParams({ ...filters, page: next }),
    clear: () => setSearchParams({}),
  };
}
