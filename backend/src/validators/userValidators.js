import { z } from 'zod';
import { ROLES } from '../utils/constants.js';
import { pagination, searchTerm } from './common.js';

export const listUsersSchema = z.object({
  ...pagination,
  search: searchTerm,
  role: z.enum(Object.values(ROLES)).optional(),
  isActive: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
});

export const updateUserStatusSchema = z.strictObject({ isActive: z.boolean() });

export const listCustomersSchema = z.object({ ...pagination, search: searchTerm });
