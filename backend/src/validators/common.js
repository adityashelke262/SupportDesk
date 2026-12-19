import { z } from 'zod';

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Must be a valid id');

export const idParams = z.object({ id: objectId });

// Query values arrive as text, so coerce turns "2" into 2.
export const pagination = {
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
};

const MAX_PERIOD_DAYS = 366;

// Two optional dates such as 2026-12-01. They must be given together.
export const period = { from: z.iso.date().optional(), to: z.iso.date().optional() };

export function isValidPeriod({ from, to }) {
  if (!from && !to) return true;
  if (!from || !to) return false;
  const days = (new Date(to) - new Date(from)) / (24 * 60 * 60 * 1000);
  return days >= 0 && days < MAX_PERIOD_DAYS;
}

export const invalidPeriod = {
  message: `Give both dates, in order and at most ${MAX_PERIOD_DAYS} days apart`,
  path: ['from'],
};

export const searchTerm = z
  .string()
  .trim()
  .min(1)
  .max(100)
  // MongoDB cannot search for a null character.
  .refine((value) => !value.includes('\0'), 'Contains an invalid character')
  .optional();
