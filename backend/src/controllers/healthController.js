import { isDatabaseConnected } from '../config/database.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';

export function getHealth(_req, res) {
  if (!isDatabaseConnected()) {
    throw new AppError(503, 'DATABASE_UNAVAILABLE', 'The database is not connected');
  }
  sendSuccess(res, { api: 'up', database: 'connected' });
}
