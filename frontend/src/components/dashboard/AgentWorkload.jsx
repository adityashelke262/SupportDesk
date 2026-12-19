import { Link } from 'react-router-dom';
import Panel from '../common/Panel.jsx';

export default function AgentWorkload({ agents }) {
  return (
    <Panel title="Agent workload">
      {agents.length === 0 && <p className="muted">There are no support agents yet.</p>}
      {agents.length > 0 && (
        <div className="table-wrapper table-wrapper--plain">
          <table className="table">
            <thead>
              <tr>
                <th>Agent</th>
                <th>Open</th>
                <th>In progress</th>
                <th>Resolved</th>
                <th>Closed</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {agents.map((agent) => (
                <tr key={agent._id}>
                  <td data-label="Agent">
                    <Link to={`/tickets?assignedTo=${agent._id}`} className="table__link">
                      {agent.name}
                    </Link>
                    {!agent.isActive && <span className="table__note">Inactive</span>}
                  </td>
                  <td data-label="Open">{agent.open}</td>
                  <td data-label="In progress">{agent.inProgress}</td>
                  <td data-label="Resolved">{agent.resolved}</td>
                  <td data-label="Closed">{agent.closed}</td>
                  <td data-label="Total">{agent.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
