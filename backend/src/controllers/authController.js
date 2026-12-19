import * as authService from '../services/authService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { clearAuthCookie, setAuthCookie } from '../utils/token.js';

export async function register(req, res) {
  const user = await authService.registerCustomer(req.validated.body);
  setAuthCookie(res, user._id);
  sendSuccess(res, user, { status: 201 });
}

export async function login(req, res) {
  const user = await authService.login(req.validated.body);
  setAuthCookie(res, user._id);
  sendSuccess(res, user);
}

export function logout(_req, res) {
  clearAuthCookie(res);
  sendSuccess(res, null);
}

export function getCurrentUser(req, res) {
  sendSuccess(res, req.user);
}

export async function updateProfile(req, res) {
  sendSuccess(res, await authService.updateProfile(req.user, req.validated.body));
}

export async function changePassword(req, res) {
  const user = await authService.changePassword(req.user, req.validated.body);
  // Other sessions end; this one continues with a new token.
  setAuthCookie(res, user._id);
  sendSuccess(res, null);
}
