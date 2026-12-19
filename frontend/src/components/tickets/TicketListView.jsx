import { useCallback } from 'react';
import { useFetch } from '../../hooks/useFetch.js';
import { usePageParam } from '../../hooks/usePageParam.js';
import { listTickets } from '../../services/ticketService.js';
import AsyncContent from '../common/AsyncContent.jsx';
import EmptyState from '../common/EmptyState.jsx';
import Pagination from '../common/Pagination.jsx';
import TicketTable from './TicketTable.jsx';

// The list shared by every role. Pass params as a constant defined outside the component.
export default function TicketListView({ params, showCustomer, emptyMessage, emptyAction }) {
  const [page, setPage] = usePageParam();
  const request = useFetch(useCallback(() => listTickets({ ...params, page }), [params, page]));

  return (
    <AsyncContent request={request}>
      {({ items, meta }) => (
        <>
          {items.length > 0 ? (
            <TicketTable tickets={items} showCustomer={showCustomer} />
          ) : (
            <EmptyState message={emptyMessage}>{emptyAction}</EmptyState>
          )}
          <Pagination meta={meta} onChange={setPage} />
        </>
      )}
    </AsyncContent>
  );
}
