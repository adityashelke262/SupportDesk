import { useEffect, useMemo, useState } from 'react';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import Loading from '../components/common/Loading.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { onSessionEnd } from '../services/apiClient.js';
import * as authService from '../services/authService.js';
import { AuthContext } from './AuthContext.js';

// Knows who is logged in. The cookie is unreadable to JavaScript, so we ask the server on load.
export default function AuthProvider({ children }) {
  const {
    data: user,
    error,
    isLoading,
    refetch,
    setData: setUser,
  } = useFetch(authService.getCurrentUser);
  const [hasLoggedOut, setHasLoggedOut] = useState(false);

  // If any request finds the session has expired, protected pages redirect to login.
  useEffect(() => onSessionEnd(() => setUser(null)), [setUser]);

  const value = useMemo(
    () => ({
      user,
      hasLoggedOut,
      async login(credentials) {
        setUser(await authService.login(credentials));
        setHasLoggedOut(false);
      },
      async register(details) {
        setUser(await authService.register(details));
        setHasLoggedOut(false);
      },
      async updateProfile(details) {
        setUser(await authService.updateProfile(details));
      },
      async logout() {
        await authService.logout();
        setHasLoggedOut(true);
        setUser(null);
      },
    }),
    [user, hasLoggedOut, setUser],
  );

  if (isLoading || error) {
    return (
      <div className="full-page">
        {isLoading ? (
          <Loading label="Loading SupportDesk" />
        ) : (
          <ErrorMessage message={error.message} onRetry={refetch} />
        )}
      </div>
    );
  }
  return <AuthContext value={value}>{children}</AuthContext>;
}
