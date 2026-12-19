import { apiClient } from './apiClient.js';

export async function listUsers(params) {
  const { data, meta } = await apiClient.get('/users', { params });
  return { items: data, meta };
}

export async function listActiveAgents() {
  const { items } = await listUsers({ role: 'agent', isActive: true, limit: 100 });
  return items;
}

export async function setUserStatus(id, isActive) {
  return (await apiClient.patch(`/users/${id}/status`, { isActive })).data;
}

export async function listCustomers(search) {
  const params = { limit: 20, ...(search && { search }) };
  return (await apiClient.get('/users/customers', { params })).data;
}
