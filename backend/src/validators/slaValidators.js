import { z } from 'zod';
import { TICKET_PRIORITY } from '../utils/constants.js';

const hours = z.number().int('Use whole hours').min(1, 'Must be at least 1').max(720, 'Must be at most 720');

export const slaParams = z.object({ priority: z.enum(Object.values(TICKET_PRIORITY)) });

export const updateSlaSchema = z
  .strictObject({ responseHours: hours, resolutionHours: hours })
  .refine(({ responseHours, resolutionHours }) => responseHours <= resolutionHours, {
    message: 'Must not be shorter than the response time',
    path: ['resolutionHours'],
  });
