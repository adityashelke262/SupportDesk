import { listActiveAgents } from '../services/userService.js';
import { ROLES } from '../utils/constants.js';
import { useAuth } from './useAuth.js';
import { useFetch } from './useFetch.js';

const nobody = async () => null;

// Only administrators may list and assign agents. For everyone else the data stays null.
export function useActiveAgents() {
  const { user } = useAuth();
  return useFetch(user.role === ROLES.ADMIN ? listActiveAgents : nobody);
}
