import { apiClient } from './apiClient.js';

export async function getStats() {
  return (await apiClient.get('/dashboard/stats')).data;
}
