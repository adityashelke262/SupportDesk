import bcrypt from 'bcrypt';
import { User } from '../models/index.js';
import { SALT_ROUNDS } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { ROLES } from '../utils/constants.js';

// Compared when the email is unknown, so both failures take about the same time.
const placeholderHash = bcrypt.hash('placeholder', SALT_ROUNDS);

export function registerCustomer({ name, email, password }) {
  // A duplicate email is rejected by the unique index and becomes a 409 in the error handler.
  return User.create({ name, email, password, role: ROLES.CUSTOMER });
}

export async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+password');
  const isMatch = await bcrypt.compare(password, user?.password ?? (await placeholderHash));

  if (!user || !isMatch) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password');
  }
  // Checked last, so only someone who knows the password learns that the account is disabled.
  if (!user.isActive) {
    throw new AppError(403, 'ACCOUNT_DISABLED', 'This account has been deactivated');
  }
  return user;
}

export function updateProfile(user, { name }) {
  user.name = name;
  return user.save();
}

export async function changePassword(user, { currentPassword, newPassword }) {
  const { password } = await User.findById(user._id).select('+password');
  if (!(await bcrypt.compare(currentPassword, password))) {
    const details = [{ field: 'currentPassword', message: 'Incorrect password' }];
    throw new AppError(400, 'INCORRECT_PASSWORD', 'Your current password is incorrect', details);
  }
  user.password = newPassword;
  // Tokens record whole seconds, so this must not be more precise than they are.
  user.passwordChangedAt = new Date(Math.floor(Date.now() / 1000) * 1000);
  return user.save();
}
