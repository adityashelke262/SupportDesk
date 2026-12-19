import { apiClient } from './apiClient.js';

const COMMENTS_PER_REQUEST = 100;

export async function listTickets(params) {
  const { data, meta } = await apiClient.get('/tickets', { params });
  return { items: data, meta };
}

export async function getTicket(id) {
  return (await apiClient.get(`/tickets/${id}`)).data;
}

export async function createTicket(details) {
  return (await apiClient.post('/tickets', details)).data;
}

export async function updateTicket(id, changes) {
  return (await apiClient.patch(`/tickets/${id}`, changes)).data;
}

// Pass null to remove the current agent.
export async function assignTicket(id, agentId) {
  return (await apiClient.patch(`/tickets/${id}/assign`, { agentId })).data;
}

export async function deleteTicket(id) {
  await apiClient.delete(`/tickets/${id}`);
}

// Reads every page, so a long conversation is never cut short.
export async function listComments(ticketId) {
  const comments = [];
  let page = 1;
  let totalPages;
  do {
    const params = { page, limit: COMMENTS_PER_REQUEST };
    const { data, meta } = await apiClient.get(`/tickets/${ticketId}/comments`, { params });
    comments.push(...data);
    totalPages = meta.totalPages;
    page += 1;
  } while (page <= totalPages);
  return comments;
}

export async function addComment(ticketId, { message, isInternal }) {
  return (await apiClient.post(`/tickets/${ticketId}/comments`, { message, isInternal })).data;
}
