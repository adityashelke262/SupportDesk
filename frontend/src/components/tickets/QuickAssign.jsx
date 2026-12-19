import { useAction } from '../../hooks/useAction.js';
import { assignTicket } from '../../services/ticketService.js';

// Assigns a ticket directly from a list.
export default function QuickAssign({ ticket, agents, onAssigned }) {
  const { run, error, isPending } = useAction(async (agentId) => {
    await assignTicket(ticket._id, agentId);
    onAssigned();
  });

  return (
    <>
      <select
        className="control control--small"
        aria-label={`Assign ${ticket.title}`}
        value=""
        disabled={isPending}
        onChange={(event) => run(event.target.value)}
      >
        <option value="" disabled>
          {isPending ? 'Assigning…' : 'Assign to…'}
        </option>
        {agents.map((agent) => (
          <option key={agent._id} value={agent._id}>
            {agent.name}
          </option>
        ))}
      </select>
      {error && (
        <span className="field__error" role="alert">
          {error.message}
        </span>
      )}
    </>
  );
}
