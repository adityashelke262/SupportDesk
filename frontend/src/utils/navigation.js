import {
  Activity,
  Archive,
  Bell,
  ChartLine,
  CircleCheck,
  Flame,
  Headset,
  Inbox,
  LayoutDashboard,
  Settings,
  SquareKanban,
  SquarePlus,
  Ticket,
  Timer,
  Users,
} from 'lucide-react';
import { ROLES } from './constants.js';

const dashboard = { to: '/', label: 'Dashboard', icon: LayoutDashboard };
const board = { to: '/board', label: 'Board', icon: SquareKanban };
const unassigned = { to: '/unassigned', label: 'Unassigned', icon: Inbox };
const notifications = { to: '/notifications', label: 'Notifications', icon: Bell };
const settings = { to: '/settings', label: 'Settings', icon: Settings };

// The sidebar for each role, in groups.
export const NAVIGATION = {
  [ROLES.CUSTOMER]: [
    {
      heading: 'Support',
      items: [
        dashboard,
        { to: '/tickets', label: 'My tickets', icon: Ticket },
        { to: '/tickets/new', label: 'Create ticket', icon: SquarePlus },
      ],
    },
    { heading: 'Account', items: [notifications, settings] },
  ],
  [ROLES.AGENT]: [
    { heading: 'Overview', items: [dashboard] },
    {
      heading: 'Tickets',
      items: [{ to: '/tickets', label: 'Assigned to me', icon: Ticket }, board, unassigned],
    },
    { heading: 'Account', items: [notifications, settings] },
  ],
  [ROLES.ADMIN]: [
    {
      heading: 'Overview',
      items: [dashboard, { to: '/analytics', label: 'Analytics', icon: ChartLine }],
    },
    {
      heading: 'Tickets',
      items: [
        { to: '/tickets', label: 'All tickets', icon: Ticket },
        board,
        unassigned,
        { to: '/queue', label: 'Priority queue', icon: Flame },
        { to: '/resolved', label: 'Resolved', icon: CircleCheck },
        { to: '/closed', label: 'Closed', icon: Archive },
      ],
    },
    {
      heading: 'People',
      items: [
        { to: '/users', label: 'Users', icon: Users },
        { to: '/agents', label: 'Agents', icon: Headset },
      ],
    },
    {
      heading: 'Updates',
      items: [notifications, { to: '/activity', label: 'Activity', icon: Activity }],
    },
    {
      heading: 'Setup',
      items: [{ to: '/sla', label: 'SLA targets', icon: Timer }, settings],
    },
  ],
};

// The names shown in the top bar, for example ['Tickets', 'Board'].
export function findBreadcrumb(role, pathname) {
  for (const { heading, items } of NAVIGATION[role]) {
    const item = items.find(({ to }) => to === pathname);
    if (item) return [heading, item.label];
  }
  if (pathname === '/tickets/new') return ['Tickets', 'Create ticket'];
  return pathname.startsWith('/tickets/') ? ['Tickets', 'Ticket details'] : [];
}
