// Single source of truth for every enumerated value in the system.
export const ROLES = Object.freeze({
  CUSTOMER: 'customer',
  AGENT: 'agent',
  ADMIN: 'admin',
});

export const TICKET_STATUS = Object.freeze({
  OPEN: 'Open',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
});

export const TICKET_PRIORITY = Object.freeze({
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
});

export const TICKET_CATEGORY = Object.freeze({
  TECHNICAL: 'Technical Issue',
  BILLING: 'Billing',
  ACCOUNT: 'Account Access',
  GENERAL: 'General Inquiry',
  FEATURE: 'Feature Request',
  OTHER: 'Other',
});

export const ACTIVITY_ACTION = Object.freeze({
  CREATED: 'created',
  STATUS_CHANGED: 'status_changed',
  PRIORITY_CHANGED: 'priority_changed',
  ASSIGNED: 'assigned',
  UNASSIGNED: 'unassigned',
});
