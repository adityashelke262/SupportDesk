import { Link } from 'react-router-dom';
import { formatHours, formatPercent } from '../../utils/format.js';
import Avatar from '../common/Avatar.jsx';
import Panel from '../common/Panel.jsx';

// Active and overdue describe this moment. The other columns describe the chosen period.
export default function AgentPerformance({ agents }) {
  return (
    <Panel title="Agent performance">
      {agents.length === 0 && <p className="muted">There are no support agents yet.</p>}
      {agents.length > 0 && (
        <div className="table-wrapper table-wrapper--plain">
          <table className="table">
            <thead>
              <tr>
                <th>Agent</th>
                <th>Active now</th>
                <th>Overdue now</th>
                <th>Resolved</th>
                <th>Avg. resolution</th>
                <th>On time</th>
              </tr>
            </thead>
            <tbody>
              {agents.map((agent) => (
                <tr key={agent._id}>
                  <td data-label="Agent">
                    <Link to={`/tickets?assignedTo=${agent._id}`} className="table__link person">
                      <Avatar name={agent.name} />
                      {agent.name}
                    </Link>
                    {!agent.isActive && <span className="table__note">Inactive</span>}
                  </td>
                  <td data-label="Active now">{agent.active}</td>
                  <td data-label="Overdue now">
                    {agent.overdue > 0 ? (
                      <span className="badge badge--danger">{agent.overdue}</span>
                    ) : (
                      0
                    )}
                  </td>
                  <td data-label="Resolved">{agent.resolved}</td>
                  <td data-label="Avg. resolution">{formatHours(agent.avgResolutionHours)}</td>
                  <td data-label="On time">{formatPercent(agent.slaMet)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
