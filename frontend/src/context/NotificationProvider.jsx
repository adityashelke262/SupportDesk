import { useEffect, useMemo } from 'react';
import { useFetch } from '../hooks/useFetch.js';
import { getUnreadCount } from '../services/notificationService.js';
import { NotificationContext } from './NotificationContext.js';

const ONE_MINUTE = 60_000;

// Asks for the number of unread notifications once a minute, but not in a hidden tab.
// If a request fails, the badge is simply absent until the next one succeeds.
export default function NotificationProvider({ children }) {
  const { data, refetch } = useFetch(getUnreadCount, { keepPrevious: true });

  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) refetch();
    }, ONE_MINUTE);
    return () => clearInterval(timer);
  }, [refetch]);

  const value = useMemo(() => ({ unread: data ?? 0, refresh: refetch }), [data, refetch]);
  return <NotificationContext value={value}>{children}</NotificationContext>;
}
