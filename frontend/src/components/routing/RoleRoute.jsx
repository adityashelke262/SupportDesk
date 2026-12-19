import { Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import NotFound from '../../pages/NotFound.jsx';

export default function RoleRoute({ role }) {
  const { user } = useAuth();
  return user.role === role ? <Outlet /> : <NotFound />;
}
