import { apiClient } from './apiClient.js';

// Being logged out is a normal answer here, so it becomes null instead of an error.
export async function getCurrentUser() {
  try {
    return (await apiClient.get('/auth/me')).data;
  } catch (error) {
    if (error.status === 401) return null;
    throw error;
  }
}

export async function login({ email, password }) {
  return (await apiClient.post('/auth/login', { email, password })).data;
}

export async function register({ name, email, password }) {
  return (await apiClient.post('/auth/register', { name, email, password })).data;
}

export async function logout() {
  await apiClient.post('/auth/logout');
}

export async function updateProfile({ name }) {
  return (await apiClient.patch('/auth/me', { name })).data;
}

export async function changePassword({ currentPassword, newPassword }) {
  await apiClient.patch('/auth/password', { currentPassword, newPassword });
}
