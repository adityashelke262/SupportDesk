import PageHeader from '../components/common/PageHeader.jsx';
import TicketListView from '../components/tickets/TicketListView.jsx';

// Ready-made ticket lists. Filters that a view already fixes are hidden.
const VIEWS = {
  unassigned: {
    title: 'Unassigned tickets',
    subtitle: 'Waiting for an administrator to assign them to an agent',
    params: { assignedTo: 'unassigned', queue: 'active' },
    hiddenFilters: ['assignedTo', 'queue'],
    emptyMessage: 'Every active ticket has an agent.',
  },
  queue: {
    title: 'Priority queue',
    subtitle: 'Active tickets with high or critical priority, next deadline first',
    params: { queue: 'urgent', sort: 'due' },
    hiddenFilters: ['queue', 'sort'],
    emptyMessage: 'There are no urgent tickets.',
  },
  resolved: {
    title: 'Resolved tickets',
    subtitle: 'Solved, and waiting to be closed or reopened',
    params: { status: 'Resolved' },
    hiddenFilters: ['status', 'queue'],
    emptyMessage: 'There are no resolved tickets.',
  },
  closed: {
    title: 'Closed tickets',
    subtitle: 'Finished requests',
    params: { status: 'Closed' },
    hiddenFilters: ['status', 'queue'],
    emptyMessage: 'There are no closed tickets.',
  },
};

export default function SavedView({ name }) {
  const { title, subtitle, params, hiddenFilters, emptyMessage } = VIEWS[name];
  return (
    <>
      <PageHeader title={title} subtitle={subtitle} />
      {/* The key starts each view fresh, so one never shows the rows of another. */}
      <TicketListView
        key={name}
        fixedParams={params}
        hiddenFilters={hiddenFilters}
        emptyMessage={emptyMessage}
      />
    </>
  );
}
