import { apiClient } from './apiClient.js';

export async function listPolicies() {
  return (await apiClient.get('/sla-policies')).data;
}

export async function updatePolicy(priority, { responseHours, resolutionHours }) {
  const body = { responseHours, resolutionHours };
  return (await apiClient.patch(`/sla-policies/${priority}`, body)).data;
}
