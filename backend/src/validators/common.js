import { z } from 'zod';

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Must be a valid id');

export const idParams = z.object({ id: objectId });

// Query values arrive as text, so coerce turns "2" into 2.
export const pagination = {
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
};

export const searchTerm = z
  .string()
  .trim()
  .min(1)
  .max(100)
  // MongoDB cannot search for a null character.
  .refine((value) => !value.includes('\0'), 'Contains an invalid character')
  .optional();
