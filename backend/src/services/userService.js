import { User } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { ROLES } from '../utils/constants.js';
import { containsText, paginate } from '../utils/query.js';

export function listUsers({ search, role, isActive, page, limit }) {
  const filter = {};
  if (role) filter.role = role;
  if (isActive !== undefined) filter.isActive = isActive;
  if (search) {
    const text = containsText(search);
    filter.$or = [{ name: text }, { email: text }];
  }
  return paginate(User.find(filter).sort({ name: 1, _id: 1 }), { page, limit });
}

export async function getUser(id) {
  const user = await User.findById(id);
  if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  return user;
}

export async function setUserStatus(admin, id, isActive) {
  if (admin._id.equals(id) && !isActive) {
    throw new AppError(409, 'CANNOT_DEACTIVATE_SELF', 'You cannot deactivate your own account');
  }
  const user = await getUser(id);
  user.isActive = isActive;
  return user.save();
}

// The little that staff need to create a ticket for someone.
export function listCustomers({ search, page, limit }) {
  const filter = { role: ROLES.CUSTOMER, isActive: true };
  if (search) {
    const text = containsText(search);
    filter.$or = [{ name: text }, { email: text }];
  }
  const customers = User.find(filter).select('name email').sort({ name: 1, _id: 1 });
  return paginate(customers, { page, limit });
}
