import { User } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { AUTH_COOKIE, readToken } from '../utils/token.js';

// Who are you? Loads the user on every request, so deactivation takes effect immediately.
export async function authenticate(req, _res, next) {
  const token = readToken(req.cookies[AUTH_COOKIE]);
  const user = token && (await User.findById(token.userId).select('+passwordChangedAt'));
  // Changing the password ends every other session.
  const isOutdated = user?.passwordChangedAt && token.issuedAt < user.passwordChangedAt;

  if (!user?.isActive || isOutdated) {
    throw new AppError(401, 'NOT_AUTHENTICATED', 'Please log in to continue');
  }
  req.user = user;
  next();
}

// Are you allowed? Must run after authenticate.
export function authorize(...roles) {
  return (req, _res, next) => {
    if (!roles.includes(req.user.role)) {
      throw new AppError(403, 'FORBIDDEN', 'You do not have permission to do this');
    }
    next();
  };
}
