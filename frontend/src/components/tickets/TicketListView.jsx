import { useCallback } from 'react';
import { useActiveAgents } from '../../hooks/useActiveAgents.js';
import { useAuth } from '../../hooks/useAuth.js';
import { useFetch } from '../../hooks/useFetch.js';
import { isObjectId, isOneOf, useListParams } from '../../hooks/useListParams.js';
import { listTickets } from '../../services/ticketService.js';
import { CATEGORIES, PRIORITIES, ROLES, STATUSES } from '../../utils/constants.js';
import { parsePeriod } from '../../utils/period.js';
import ErrorMessage from '../common/ErrorMessage.jsx';
import FilterBar from '../common/FilterBar.jsx';
import PagedList from '../common/PagedList.jsx';
import TicketTable from './TicketTable.jsx';

const ALLOWED = {
  search: Boolean,
  status: isOneOf(STATUSES),
  priority: isOneOf(PRIORITIES),
  category: isOneOf(CATEGORIES),
  queue: isOneOf(['active', 'overdue']),
  assignedTo: (value) => value === 'unassigned' || isObjectId(value),
  created: (value) => parsePeriod(value) !== null,
  sort: isOneOf(['oldest', 'updated', 'due']),
};

const sameLabel = (values) => values.map((value) => ({ value, label: value }));

const FILTERS = [
  { name: 'status', label: 'Status', all: 'All statuses', options: sameLabel(STATUSES) },
  { name: 'priority', label: 'Priority', all: 'All priorities', options: sameLabel(PRIORITIES) },
  { name: 'category', label: 'Category', all: 'All categories', options: sameLabel(CATEGORIES) },
];

const QUEUE = {
  name: 'queue',
  label: 'Work',
  all: 'All work',
  options: [
    { value: 'active', label: 'Still active' },
    { value: 'overdue', label: 'Overdue' },
  ],
};

const makeSort = (isStaff) => ({
  name: 'sort',
  label: 'Sort by',
  all: 'Newest first',
  options: [
    { value: 'oldest', label: 'Oldest first' },
    { value: 'updated', label: 'Recently updated' },
    // This also hides finished tickets, which have no deadline.
    ...(isStaff ? [{ value: 'due', label: 'Next deadline' }] : []),
  ],
});

const makeAssigneeFilter = (agents) => ({
  name: 'assignedTo',
  label: 'Assigned to',
  all: 'Anyone',
  options: [
    { value: 'unassigned', label: 'Unassigned' },
    ...agents.map(({ _id, name }) => ({ value: _id, label: name })),
  ],
});

function toQuery({ created, ...params }, fixedParams) {
  return { ...params, ...(created && parsePeriod(created)), ...fixedParams };
}

// The list shared by every role. `fixedParams` always apply and override the address.
// Pass them as constants defined outside the component.
export default function TicketListView({
  fixedParams,
  hiddenFilters = [],
  emptyMessage,
  emptyAction,
}) {
  const { user } = useAuth();
  const isStaff = user.role !== ROLES.CUSTOMER;
  const agents = useActiveAgents();
  const list = useListParams(ALLOWED);
  const request = useFetch(
    useCallback(() => listTickets(toQuery(list.params, fixedParams)), [list.params, fixedParams]),
    { keepPrevious: true },
  );

  const filters = [
    ...FILTERS,
    ...(isStaff ? [QUEUE] : []),
    ...(user.role === ROLES.ADMIN ? [makeAssigneeFilter(agents.data ?? [])] : []),
    makeSort(isStaff),
  ].filter(({ name }) => !hiddenFilters.includes(name));

  return (
    <>
      {agents.error && <ErrorMessage message={agents.error.message} onRetry={agents.refetch} />}
      <FilterBar list={list} searchLabel="Search text or reference" filters={filters} />
      <PagedList
        request={request}
        list={list}
        noun="tickets"
        emptyMessage={emptyMessage}
        emptyAction={emptyAction}
      >
        {(tickets) => (
          <TicketTable
            tickets={tickets}
            isStaff={isStaff}
            agents={agents.data}
            onAssigned={request.refetch}
          />
        )}
      </PagedList>
    </>
  );
}
