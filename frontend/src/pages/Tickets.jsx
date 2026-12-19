import { useAuth } from '../hooks/useAuth.js';
import { ROLES } from '../utils/constants.js';
import AllTickets from './admin/AllTickets.jsx';
import AssignedTickets from './agent/AssignedTickets.jsx';
import MyTickets from './customer/MyTickets.jsx';

const LISTS = {
  [ROLES.CUSTOMER]: MyTickets,
  [ROLES.AGENT]: AssignedTickets,
  [ROLES.ADMIN]: AllTickets,
};

export default function Tickets() {
  const { user } = useAuth();
  const RoleTickets = LISTS[user.role];
  return <RoleTickets />;
}
