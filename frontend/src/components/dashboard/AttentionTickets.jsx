import { useActiveAgents } from '../../hooks/useActiveAgents.js';
import { useFetch } from '../../hooks/useFetch.js';
import AsyncContent from '../common/AsyncContent.jsx';
import EmptyState from '../common/EmptyState.jsx';
import Panel from '../common/Panel.jsx';
import TicketTable from '../tickets/TicketTable.jsx';

// The tickets whose deadline comes first. `fetcher` must be defined outside the component.
export default function AttentionTickets({ title, fetcher, action, onChanged }) {
  const agents = useActiveAgents();
  const request = useFetch(fetcher, { keepPrevious: true });

  function handleAssigned() {
    request.refetch();
    onChanged?.();
  }

  return (
    <Panel title={title} action={action}>
      <AsyncContent request={request}>
        {({ items }) =>
          items.length === 0 ? (
            <EmptyState message="Nothing is waiting. Well done!" />
          ) : (
            <TicketTable
              tickets={items}
              isStaff
              isPlain
              agents={agents.data}
              onAssigned={handleAssigned}
            />
          )
        }
      </AsyncContent>
    </Panel>
  );
}
