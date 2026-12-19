import * as commentService from '../services/commentService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function list(req, res) {
  const { params, query } = req.validated;
  const { items, meta } = await commentService.listComments(req.user, params.id, query);
  sendSuccess(res, items, { meta });
}

export async function create(req, res) {
  const { params, body } = req.validated;
  const comment = await commentService.addComment(req.user, params.id, body.message);
  sendSuccess(res, comment, { status: 201 });
}
