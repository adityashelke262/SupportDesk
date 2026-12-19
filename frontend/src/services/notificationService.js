import { apiClient } from './apiClient.js';

export async function listNotifications(params) {
  const { data, meta } = await apiClient.get('/notifications', { params });
  return { items: data, meta };
}

export async function getUnreadCount() {
  return (await apiClient.get('/notifications/unread-count')).data.count;
}

export async function markRead(id) {
  return (await apiClient.patch(`/notifications/${id}/read`)).data;
}

export async function markAllRead() {
  await apiClient.patch('/notifications/read-all');
}
