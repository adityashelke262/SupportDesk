import { listActivity } from '../services/activityService.js';
import { getAnalytics } from '../services/analyticsService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function analytics(req, res) {
  sendSuccess(res, await getAnalytics(req.validated.query));
}

export async function activity(req, res) {
  const { items, meta } = await listActivity(req.validated.query);
  sendSuccess(res, items, { meta });
}
