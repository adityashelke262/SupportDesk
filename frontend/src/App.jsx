import { Route, Routes } from 'react-router-dom';
import DashboardLayout from './components/layout/DashboardLayout.jsx';
import GuestRoute from './components/routing/GuestRoute.jsx';
import ProtectedRoute from './components/routing/ProtectedRoute.jsx';
import RoleRoute from './components/routing/RoleRoute.jsx';
import UserManagement from './pages/admin/UserManagement.jsx';
import UnassignedTickets from './pages/agent/UnassignedTickets.jsx';
import Login from './pages/auth/Login.jsx';
import Register from './pages/auth/Register.jsx';
import CreateTicket from './pages/customer/CreateTicket.jsx';
import Dashboard from './pages/Dashboard.jsx';
import NotFound from './pages/NotFound.jsx';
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
          <Route element={<RoleRoute role={ROLES.CUSTOMER} />}>
            <Route path="tickets/new" element={<CreateTicket />} />
          </Route>
          <Route element={<RoleRoute role={ROLES.AGENT} />}>
            <Route path="unassigned" element={<UnassignedTickets />} />
          </Route>
          <Route element={<RoleRoute role={ROLES.ADMIN} />}>
            <Route path="users" element={<UserManagement />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  );
}
