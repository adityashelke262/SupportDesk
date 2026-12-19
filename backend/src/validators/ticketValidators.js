import { z } from 'zod';
import { TICKET_CATEGORY, TICKET_PRIORITY, TICKET_STATUS } from '../utils/constants.js';
import {
  invalidPeriod,
  isValidPeriod,
  objectId,
  pagination,
  period,
  searchTerm,
} from './common.js';

const title = z.string().trim().min(5, 'Must be at least 5 characters').max(120);
const description = z.string().trim().min(10, 'Must be at least 10 characters').max(5000);
const category = z.enum(Object.values(TICKET_CATEGORY));
const priority = z.enum(Object.values(TICKET_PRIORITY));
const status = z.enum(Object.values(TICKET_STATUS));

export const createTicketSchema = z.object({
  title,
  description,
  category,
  priority: priority.default(TICKET_PRIORITY.MEDIUM),
  // Required when staff create a ticket, ignored for customers.
  customerId: objectId.optional(),
});

// strictObject rejects unknown fields, so a mistake such as sending assignedTo is reported.
export const updateTicketSchema = z
  .strictObject({ title, description, category, priority, status })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'Provide at least one field to update');

// null removes the current assignee.
export const assignTicketSchema = z.strictObject({ agentId: objectId.nullable() });

export const listTicketsSchema = z
  .object({
    ...pagination,
    ...period,
    queue: z.enum(['active', 'urgent', 'overdue']).optional(),
    search: searchTerm,
    status: status.optional(),
    priority: priority.optional(),
    category: category.optional(),
    assignedTo: z.union([z.enum(['me', 'unassigned']), objectId]).optional(),
    sort: z.enum(['newest', 'oldest', 'updated', 'due']).default('newest'),
  })
  .refine(isValidPeriod, invalidPeriod);
