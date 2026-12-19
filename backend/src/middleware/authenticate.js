import { User } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { AUTH_COOKIE, readUserId } from '../utils/token.js';

// Who are you? Loads the user on every request, so deactivation takes effect immediately.
export async function authenticate(req, _res, next) {
  const userId = readUserId(req.cookies[AUTH_COOKIE]);
  const user = userId && (await User.findById(userId));

  if (!user?.isActive) {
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
