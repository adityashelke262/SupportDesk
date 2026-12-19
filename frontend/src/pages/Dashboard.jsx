import { useAuth } from '../hooks/useAuth.js';
import { ROLES } from '../utils/constants.js';
import AdminDashboard from './admin/AdminDashboard.jsx';
import AgentDashboard from './agent/AgentDashboard.jsx';
import CustomerDashboard from './customer/CustomerDashboard.jsx';

const DASHBOARDS = {
  [ROLES.CUSTOMER]: CustomerDashboard,
  [ROLES.AGENT]: AgentDashboard,
  [ROLES.ADMIN]: AdminDashboard,
};

export default function Dashboard() {
  const { user } = useAuth();
  const RoleDashboard = DASHBOARDS[user.role];
  return <RoleDashboard />;
}
