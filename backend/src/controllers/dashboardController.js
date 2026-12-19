import * as dashboardService from '../services/dashboardService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function getStats(req, res) {
  sendSuccess(res, await dashboardService.getStats(req.user));
}
