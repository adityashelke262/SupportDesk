import { Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import NotFound from '../../pages/NotFound.jsx';

export default function RoleRoute({ roles }) {
  const { user } = useAuth();
  return roles.includes(user.role) ? <Outlet /> : <NotFound />;
}
