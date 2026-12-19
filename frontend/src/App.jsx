import { Route, Routes } from 'react-router-dom';
import DashboardLayout from './components/layout/DashboardLayout.jsx';
import GuestRoute from './components/routing/GuestRoute.jsx';
import ProtectedRoute from './components/routing/ProtectedRoute.jsx';
import RoleRoute from './components/routing/RoleRoute.jsx';
import ActivityLog from './pages/admin/ActivityLog.jsx';
import Agents from './pages/admin/Agents.jsx';
import Analytics from './pages/admin/Analytics.jsx';
import SlaTargets from './pages/admin/SlaTargets.jsx';
import UserManagement from './pages/admin/UserManagement.jsx';
import Login from './pages/auth/Login.jsx';
import Register from './pages/auth/Register.jsx';
import Board from './pages/Board.jsx';
import CreateTicket from './pages/CreateTicket.jsx';
import Dashboard from './pages/Dashboard.jsx';
import NotFound from './pages/NotFound.jsx';
import Notifications from './pages/Notifications.jsx';
import SavedView from './pages/SavedView.jsx';
import Settings from './pages/Settings.jsx';
import TicketDetails from './pages/TicketDetails.jsx';
import Tickets from './pages/Tickets.jsx';
import { ROLES } from './utils/constants.js';

export default function App() {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="tickets" element={<Tickets />} />
          <Route path="tickets/:id" element={<TicketDetails />} />
          <Route path="tickets/new" element={<CreateTicket />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="settings" element={<Settings />} />
          <Route element={<RoleRoute roles={[ROLES.AGENT, ROLES.ADMIN]} />}>
            <Route path="board" element={<Board />} />
            <Route path="unassigned" element={<SavedView name="unassigned" />} />
          </Route>
          <Route element={<RoleRoute roles={[ROLES.ADMIN]} />}>
            <Route path="analytics" element={<Analytics />} />
            <Route path="queue" element={<SavedView name="queue" />} />
            <Route path="resolved" element={<SavedView name="resolved" />} />
            <Route path="closed" element={<SavedView name="closed" />} />
            <Route path="users" element={<UserManagement />} />
            <Route path="agents" element={<Agents />} />
            <Route path="activity" element={<ActivityLog />} />
            <Route path="sla" element={<SlaTargets />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  );
}
