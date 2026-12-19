import * as slaService from '../services/slaService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function list(_req, res) {
  sendSuccess(res, await slaService.listPolicies());
}

export async function update(req, res) {
  const { params, body } = req.validated;
  sendSuccess(res, await slaService.updatePolicy(params.priority, body));
}
