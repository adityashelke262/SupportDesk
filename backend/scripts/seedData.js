import { ROLES, TICKET_CATEGORY, TICKET_PRIORITY, TICKET_STATUS } from '../src/utils/constants.js';

// Fictional people for development only. example.com can never receive real mail.
export const users = [
  { key: 'admin', name: 'Morgan Ellis', email: 'admin@example.com', role: ROLES.ADMIN },
  { key: 'agent1', name: 'Priya Nair', email: 'agent1@example.com', role: ROLES.AGENT },
  { key: 'agent2', name: 'Daniel Brooks', email: 'agent2@example.com', role: ROLES.AGENT },
  { key: 'customer1', name: 'Olivia Reyes', email: 'customer1@example.com', role: ROLES.CUSTOMER },
  { key: 'customer2', name: 'Sam Whitfield', email: 'customer2@example.com', role: ROLES.CUSTOMER },
];

// daysAgo is when the ticket was opened. The seed script derives its history from these fields.
export const tickets = [
  {
    title: 'API requests fail with rate limit errors',
    description: 'Our integration started receiving 429 responses this morning although traffic is normal.',
    createdBy: 'customer1', assignedTo: 'agent1', daysAgo: 1,
    category: TICKET_CATEGORY.TECHNICAL, priority: TICKET_PRIORITY.CRITICAL, status: TICKET_STATUS.IN_PROGRESS,
    comments: [
      ['agent1', 'Thanks for reporting this. Could you share the time of the first failed request?'],
      ['customer1', 'The first one was at about 09:15 this morning.'],
    ],
  },
  {
    title: 'Charged twice for the monthly plan',
    description: 'My card statement shows two identical charges for this month. Please refund one of them.',
    createdBy: 'customer1', assignedTo: 'agent2', daysAgo: 3,
    category: TICKET_CATEGORY.BILLING, priority: TICKET_PRIORITY.HIGH, status: TICKET_STATUS.OPEN,
    comments: [],
  },
  {
    title: 'Add a dark theme to the dashboard',
    description: 'A dark theme would make the dashboard much easier to use during night shifts.',
    createdBy: 'customer1', assignedTo: null, daysAgo: 2,
    category: TICKET_CATEGORY.FEATURE, priority: TICKET_PRIORITY.LOW, status: TICKET_STATUS.OPEN,
    comments: [],
  },
  {
    title: 'Password reset email never arrives',
    description: 'I requested a password reset several times but nothing arrives, not even in spam.',
    createdBy: 'customer2', assignedTo: 'agent1', daysAgo: 5,
    category: TICKET_CATEGORY.ACCOUNT, priority: TICKET_PRIORITY.HIGH, status: TICKET_STATUS.RESOLVED,
    comments: [
      ['agent1', 'The address had a delivery block on it. I have removed it, please try again.'],
      ['customer2', 'It arrived this time, thank you.'],
    ],
  },
  {
    title: 'How do I export my invoices?',
    description: 'I need all invoices from the last year as PDF files for our accountant.',
    createdBy: 'customer2', assignedTo: 'agent2', daysAgo: 20,
    category: TICKET_CATEGORY.GENERAL, priority: TICKET_PRIORITY.LOW, status: TICKET_STATUS.CLOSED,
    comments: [['agent2', 'Open Billing, choose the date range, then select Export as PDF.']],
  },
  {
    title: 'File uploads stop at 99 percent',
    description: 'Uploads larger than about 20 MB stall at 99 percent in both Chrome and Firefox.',
    createdBy: 'customer2', assignedTo: 'agent2', daysAgo: 4,
    category: TICKET_CATEGORY.TECHNICAL, priority: TICKET_PRIORITY.MEDIUM, status: TICKET_STATUS.IN_PROGRESS,
    comments: [['agent2', 'I can reproduce this with a 25 MB file and am investigating.']],
  },
  {
    title: 'Update the company name on our account',
    description: 'Our company has been renamed and the account still shows the previous name.',
    createdBy: 'customer2', assignedTo: null, daysAgo: 0,
    category: TICKET_CATEGORY.OTHER, priority: TICKET_PRIORITY.MEDIUM, status: TICKET_STATUS.OPEN,
    comments: [],
  },
];
