import * as userService from '../services/userService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function list(req, res) {
  const { items, meta } = await userService.listUsers(req.validated.query);
  sendSuccess(res, items, { meta });
}

export async function get(req, res) {
  sendSuccess(res, await userService.getUser(req.validated.params.id));
}

export async function updateStatus(req, res) {
  const { params, body } = req.validated;
  sendSuccess(res, await userService.setUserStatus(req.user, params.id, body.isActive));
}

export async function listCustomers(req, res) {
  const { items, meta } = await userService.listCustomers(req.validated.query);
  sendSuccess(res, items, { meta });
}
