import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

// CSRF protection. Browsers always attach Origin to cross-site writes and scripts cannot fake it.
// Tools such as curl send no Origin, and carry no victim's cookie either.
export function verifyOrigin(req, _res, next) {
  const { origin } = req.headers;
  if (!SAFE_METHODS.has(req.method) && origin && origin !== env.CLIENT_URL) {
    throw new AppError(403, 'ORIGIN_NOT_ALLOWED', 'Requests from this website are not allowed');
  }
  next();
}
