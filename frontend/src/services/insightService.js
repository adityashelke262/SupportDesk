import { apiClient } from './apiClient.js';

export async function getAnalytics({ from, to }) {
  return (await apiClient.get('/analytics', { params: { from, to } })).data;
}

export async function listActivity(params) {
  const { data, meta } = await apiClient.get('/activity', { params });
  return { items: data, meta };
}
