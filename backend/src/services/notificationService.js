import { Notification } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { paginate } from '../utils/query.js';

// Tells people about a change. The person who made it is never notified.
// A failure is logged but not thrown, because the change itself has already been saved.
export async function notify({ type, ticket, actor, recipients, status }) {
  const ids = new Set(recipients.filter(Boolean).map(String));
  ids.delete(String(actor._id));
  try {
    await Notification.insertMany(
      [...ids].map((recipient) => ({
        recipient,
        actor: actor._id,
        type,
        ticketId: ticket._id,
        ticketTitle: ticket.title,
        status,
      })),
    );
  } catch (err) {
    console.error('Could not save notifications:', err);
  }
}

export function listNotifications(user, { unread, page, limit }) {
  const filter = { recipient: user._id, ...(unread && { readAt: null }) };
  const query = Notification.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .populate({ path: 'actor', select: 'name' });
  return paginate(query, { page, limit });
}

export function countUnread(user) {
  return Notification.countDocuments({ recipient: user._id, readAt: null });
}

export async function markRead(user, id) {
  const notification = await Notification.findOneAndUpdate(
    { _id: id, recipient: user._id },
    { $set: { readAt: new Date() } },
    { returnDocument: 'after' },
  ).populate({ path: 'actor', select: 'name' });
  if (!notification) throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'Notification not found');
  return notification;
}

export async function markAllRead(user) {
  await Notification.updateMany(
    { recipient: user._id, readAt: null },
    { $set: { readAt: new Date() } },
  );
}
