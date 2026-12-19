import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';

// Sends visitors to login and remembers where they were going.
// After a deliberate logout it forgets, because the next person may be someone else.
export default function ProtectedRoute() {
  const { user, hasLoggedOut } = useAuth();
  const location = useLocation();

  if (user) return <Outlet />;
  return <Navigate to="/login" replace state={hasLoggedOut ? null : { from: location }} />;
}
