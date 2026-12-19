import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';

// Login and registration are only for visitors. Logging in therefore redirects from here.
export default function GuestRoute() {
  const { user } = useAuth();
  const { state } = useLocation();

  return user ? <Navigate to={state?.from ?? '/'} replace /> : <Outlet />;
}
