import { useContext } from 'react';
import { NotificationContext } from '../context/NotificationContext.js';

export function useNotifications() {
  return useContext(NotificationContext);
}
