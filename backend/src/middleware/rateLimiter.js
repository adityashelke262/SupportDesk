import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const FIFTEEN_MINUTES = 15 * 60 * 1000;

export function createLimiter(options) {
  return rateLimit({
    windowMs: FIFTEEN_MINUTES,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) =>
      next(new AppError(429, 'TOO_MANY_REQUESTS', 'Too many attempts. Please try again later.')),
    ...options,
  });
}

// The API tests log in many times, so they skip these; createLimiter has its own test.
const skip = () => env.isTest;

// Only failed logins count, so normal use never reaches the limit.
export const loginLimiter = createLimiter({ limit: 10, skipSuccessfulRequests: true, skip });
export const registerLimiter = createLimiter({ limit: 20, skip });
export const passwordLimiter = createLimiter({ limit: 10, skipSuccessfulRequests: true, skip });
