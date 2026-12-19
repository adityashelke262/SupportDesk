import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const AUTH_COOKIE = 'supportdesk_token';
const ALGORITHM = 'HS256';

const cookieOptions = {
  httpOnly: true,
  secure: env.isProduction,
  sameSite: 'lax',
  path: '/api',
};

// The token says only who the user is. Role and status are read from the database.
function createToken(userId) {
  return jwt.sign({}, env.JWT_SECRET, {
    subject: String(userId),
    expiresIn: env.JWT_EXPIRES_IN,
    algorithm: ALGORITHM,
  });
}

// Returns null when the token is missing, altered or expired.
export function readToken(token) {
  if (!token) return null;
  try {
    const { sub, iat } = jwt.verify(token, env.JWT_SECRET, { algorithms: [ALGORITHM] });
    return { userId: sub, issuedAt: new Date(iat * 1000) };
  } catch (err) {
    if (err instanceof jwt.JsonWebTokenError) return null;
    throw err;
  }
}

export function setAuthCookie(res, userId) {
  const token = createToken(userId);
  // The cookie disappears at the moment the token stops being valid.
  const expires = new Date(jwt.decode(token).exp * 1000);
  res.cookie(AUTH_COOKIE, token, { ...cookieOptions, expires });
}

export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE, cookieOptions);
}
