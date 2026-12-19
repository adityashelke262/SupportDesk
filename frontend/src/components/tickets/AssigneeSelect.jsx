import { useFetch } from '../../hooks/useFetch.js';
import { listActiveAgents } from '../../services/userService.js';
import AsyncContent from '../common/AsyncContent.jsx';
import FormField from '../common/FormField.jsx';

export default function AssigneeSelect({ assignedTo, disabled, onAssign }) {
  const request = useFetch(listActiveAgents);

  return (
    <AsyncContent request={request}>
      {(agents) => {
        // A deactivated agent can still hold this ticket, so keep them visible.
        const isListed = !assignedTo || agents.some((agent) => agent._id === assignedTo._id);
        return (
          <FormField
            label="Assigned to"
            as="select"
            value={assignedTo?._id ?? ''}
            disabled={disabled}
            onChange={(event) => onAssign(event.target.value || null)}
          >
            <option value="">Unassigned</option>
            {!isListed && <option value={assignedTo._id}>{assignedTo.name} (inactive)</option>}
            {agents.map((agent) => (
              <option key={agent._id} value={agent._id}>
                {agent.name}
              </option>
            ))}
          </FormField>
        );
      }}
    </AsyncContent>
  );
}
