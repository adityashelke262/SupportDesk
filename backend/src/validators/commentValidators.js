import { z } from 'zod';
import { pagination } from './common.js';

export const createCommentSchema = z.object({
  message: z.string().trim().min(1, 'Write a message').max(2000),
});

export const listCommentsSchema = z.object({
  ...pagination,
  limit: pagination.limit.unwrap().default(50),
});
