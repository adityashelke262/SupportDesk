import { useSearchParams } from 'react-router-dom';

// Keeps the page number in the address, so refresh, back and shared links all work.
export function usePageParam() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number.parseInt(searchParams.get('page'), 10) || 1);

  function setPage(next) {
    setSearchParams((current) => {
      current.set('page', next);
      return current;
    });
  }

  return [page, setPage];
}
