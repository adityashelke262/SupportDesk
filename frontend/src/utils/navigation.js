import { Inbox, LayoutDashboard, SquarePlus, Ticket, Users } from 'lucide-react';
import { ROLES } from './constants.js';

const dashboard = { to: '/', label: 'Dashboard', icon: LayoutDashboard };

// The sidebar links for each role.
export const NAVIGATION = {
  [ROLES.CUSTOMER]: [
    dashboard,
    { to: '/tickets', label: 'My tickets', icon: Ticket },
    { to: '/tickets/new', label: 'Create ticket', icon: SquarePlus },
  ],
  [ROLES.AGENT]: [
    dashboard,
    { to: '/tickets', label: 'Assigned tickets', icon: Ticket },
    { to: '/unassigned', label: 'Unassigned tickets', icon: Inbox },
  ],
  [ROLES.ADMIN]: [
    dashboard,
    { to: '/tickets', label: 'All tickets', icon: Ticket },
    { to: '/users', label: 'User management', icon: Users },
  ],
};
