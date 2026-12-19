import { useCallback } from 'react';
import { useFetch } from '../../hooks/useFetch.js';
import { isObjectId, isOneOf, useListParams } from '../../hooks/useListParams.js';
import { listTickets } from '../../services/ticketService.js';
import { CATEGORIES, PRIORITIES, STATUSES } from '../../utils/constants.js';
import FilterBar from '../common/FilterBar.jsx';
import PagedList from '../common/PagedList.jsx';
import TicketTable from './TicketTable.jsx';

const ALLOWED = {
  search: Boolean,
  status: isOneOf(STATUSES),
  priority: isOneOf(PRIORITIES),
  category: isOneOf(CATEGORIES),
  assignedTo: (value) => value === 'unassigned' || isObjectId(value),
  sort: isOneOf(['oldest', 'updated']),
};

const sameLabel = (values) => values.map((value) => ({ value, label: value }));

const FILTERS = [
  { name: 'status', label: 'Status', all: 'All statuses', options: sameLabel(STATUSES) },
  { name: 'priority', label: 'Priority', all: 'All priorities', options: sameLabel(PRIORITIES) },
  { name: 'category', label: 'Category', all: 'All categories', options: sameLabel(CATEGORIES) },
];

const SORT = {
  name: 'sort',
  label: 'Sort by',
  all: 'Newest first',
  options: [
    { value: 'oldest', label: 'Oldest first' },
    { value: 'updated', label: 'Recently updated' },
  ],
};

// The list shared by every role. `fixedParams` always apply and override the address.
// Pass fixedParams as a constant defined outside the component.
export default function TicketListView({
  fixedParams,
  extraFilters = [],
  showCustomer,
  emptyMessage,
  emptyAction,
}) {
  const list = useListParams(ALLOWED);
  const request = useFetch(
    useCallback(() => listTickets({ ...list.params, ...fixedParams }), [list.params, fixedParams]),
    { keepPrevious: true },
  );

  return (
    <>
      <FilterBar
        list={list}
        searchLabel="Search text or reference"
        filters={[...FILTERS, ...extraFilters, SORT]}
      />
      <PagedList
        request={request}
        list={list}
        noun="tickets"
        emptyMessage={emptyMessage}
        emptyAction={emptyAction}
      >
        {(tickets) => <TicketTable tickets={tickets} showCustomer={showCustomer} />}
      </PagedList>
    </>
  );
}
