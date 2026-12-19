import AsyncContent from './AsyncContent.jsx';
import Button from './Button.jsx';
import EmptyState from './EmptyState.jsx';
import Pagination from './Pagination.jsx';

// Shows one page of results, or explains why there are none.
export default function PagedList({ request, list, noun, emptyMessage, emptyAction, children }) {
  function explainEmpty(total) {
    if (total > 0) {
      return (
        <EmptyState message={`There are no ${noun} on this page.`}>
          <Button onClick={() => list.setPage(1)}>Go to the first page</Button>
        </EmptyState>
      );
    }
    if (list.hasFilters) {
      return (
        <EmptyState message={`No ${noun} match these filters.`}>
          <Button onClick={list.clear}>Show all {noun}</Button>
        </EmptyState>
      );
    }
    return <EmptyState message={emptyMessage}>{emptyAction}</EmptyState>;
  }

  return (
    <AsyncContent request={request}>
      {({ items, meta }) =>
        items.length === 0 ? (
          explainEmpty(meta.total)
        ) : (
          <>
            {children(items)}
            <Pagination meta={meta} onChange={list.setPage} />
          </>
        )
      }
    </AsyncContent>
  );
}
