import * as ticketService from '../services/ticketService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function list(req, res) {
  const { items, meta } = await ticketService.listTickets(req.user, req.validated.query);
  sendSuccess(res, items, { meta });
}

export async function create(req, res) {
  const ticket = await ticketService.createTicket(req.user, req.validated.body);
  sendSuccess(res, ticket, { status: 201 });
}

export async function get(req, res) {
  sendSuccess(res, await ticketService.getTicket(req.user, req.validated.params.id));
}

export async function update(req, res) {
  const { params, body } = req.validated;
  sendSuccess(res, await ticketService.updateTicket(req.user, params.id, body));
}

export async function assign(req, res) {
  const { params, body } = req.validated;
  sendSuccess(res, await ticketService.assignTicket(req.user, params.id, body.agentId));
}

export async function remove(req, res) {
  await ticketService.deleteTicket(req.user, req.validated.params.id);
  sendSuccess(res, null);
}
