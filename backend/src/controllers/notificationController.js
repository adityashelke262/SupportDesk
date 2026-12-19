import * as notificationService from '../services/notificationService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function list(req, res) {
  const { items, meta } = await notificationService.listNotifications(
    req.user,
    req.validated.query,
  );
  sendSuccess(res, items, { meta });
}

export async function unreadCount(req, res) {
  sendSuccess(res, { count: await notificationService.countUnread(req.user) });
}

export async function markRead(req, res) {
  sendSuccess(res, await notificationService.markRead(req.user, req.validated.params.id));
}

export async function markAllRead(req, res) {
  await notificationService.markAllRead(req.user);
  sendSuccess(res, null);
}
