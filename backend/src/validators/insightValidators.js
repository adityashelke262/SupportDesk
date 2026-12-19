import { z } from 'zod';
import { DAY, startOfToday, toDateText } from '../utils/dates.js';
import { invalidPeriod, isValidPeriod, pagination, period } from './common.js';

const DEFAULT_DAYS = 30;

export const analyticsSchema = z
  .object(period)
  .refine(isValidPeriod, invalidPeriod)
  .transform(({ from, to }) => ({
    from: from ?? toDateText(new Date(startOfToday() - (DEFAULT_DAYS - 1) * DAY)),
    to: to ?? toDateText(startOfToday()),
  }));

// Activity is merged from two collections, so very distant pages would be slow.
export const listActivitySchema = z.object({
  page: z.coerce.number().int().min(1).max(200).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const listNotificationsSchema = z.object({
  ...pagination,
  unread: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
});
