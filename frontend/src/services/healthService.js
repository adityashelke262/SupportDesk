import { apiClient } from './apiClient.js';

export async function getHealth() {
  const { data } = await apiClient.get('/health');
  return data;
}
