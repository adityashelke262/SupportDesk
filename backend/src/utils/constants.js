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
  DETAILS_EDITED: 'details_edited',
});

// Tickets in these states still need work, so their deadlines apply.
export const ACTIVE_STATUSES = Object.freeze([TICKET_STATUS.OPEN, TICKET_STATUS.IN_PROGRESS]);

export const URGENT_PRIORITIES = Object.freeze([TICKET_PRIORITY.HIGH, TICKET_PRIORITY.CRITICAL]);

// Used until an administrator changes the targets.
export const DEFAULT_SLA_HOURS = Object.freeze({
  [TICKET_PRIORITY.LOW]: { responseHours: 24, resolutionHours: 120 },
  [TICKET_PRIORITY.MEDIUM]: { responseHours: 8, resolutionHours: 72 },
  [TICKET_PRIORITY.HIGH]: { responseHours: 4, resolutionHours: 24 },
  [TICKET_PRIORITY.CRITICAL]: { responseHours: 1, resolutionHours: 4 },
});

export const NOTIFICATION_TYPE = Object.freeze({
  TICKET_CREATED: 'ticket_created',
  ASSIGNED: 'assigned',
  REPLY: 'reply',
  INTERNAL_NOTE: 'internal_note',
  STATUS_CHANGED: 'status_changed',
});
