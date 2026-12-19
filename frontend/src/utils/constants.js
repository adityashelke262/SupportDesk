// These values must match backend/src/utils/constants.js.
export const ROLES = { CUSTOMER: 'customer', AGENT: 'agent', ADMIN: 'admin' };

export const ROLE_LABELS = { customer: 'Customer', agent: 'Support agent', admin: 'Administrator' };

export const STATUS = {
  OPEN: 'Open',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};

export const STATUSES = Object.values(STATUS);

// Tickets in these states still need work.
export const ACTIVE_STATUSES = [STATUS.OPEN, STATUS.IN_PROGRESS];

export const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export const CATEGORIES = [
  'Technical Issue',
  'Billing',
  'Account Access',
  'General Inquiry',
  'Feature Request',
  'Other',
];
