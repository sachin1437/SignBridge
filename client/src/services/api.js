import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || '';

export const api = axios.create({ baseURL: `${API_URL}/api`, withCredentials: true, timeout: 20000 });

/** Turns any axios error into a message a person can act on. */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.code === 'ECONNABORTED') return 'The request took too long. Check your connection and try again.';
  if (error?.message === 'Network Error') return 'You appear to be offline. Check your connection and try again.';
  return fallback;
}
export const getErrorCode = (error) => error?.response?.data?.code;
export const getFieldErrors = (error) => error?.response?.data?.errors || {};

// On 401 try one silent refresh (rotating refresh token), then retry the original request.
let refreshing = null;
const NO_REFRESH = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/verify-otp', '/auth/logout'];
let onSessionExpired = () => {};
export const setSessionExpiredHandler = (fn) => { onSessionExpired = fn; };

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    if (status !== 401 || !original || original._retried || NO_REFRESH.some((p) => original.url?.startsWith(p))) throw error;
    original._retried = true;
    try {
      refreshing ??= api.post('/auth/refresh').finally(() => { refreshing = null; });
      await refreshing;
      return api(original);
    } catch (refreshError) {
      onSessionExpired();
      throw refreshError;
    }
  }
);

export const authApi = {
  register: (d) => api.post('/auth/register', d).then((r) => r.data),
  verifyOtp: (d) => api.post('/auth/verify-otp', d).then((r) => r.data),
  resendOtp: (d) => api.post('/auth/resend-otp', d).then((r) => r.data),
  login: (d) => api.post('/auth/login', d).then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
  forgot: (d) => api.post('/auth/forgot-password', d).then((r) => r.data),
  reset: (d) => api.post('/auth/reset-password', d).then((r) => r.data),
};
export const userApi = {
  search: (params) => api.get('/users/search', { params }).then((r) => r.data),
  profile: (username) => api.get(`/users/${username}`).then((r) => r.data),
  update: (formData) => api.patch('/users/profile', formData).then((r) => r.data),
  password: (d) => api.patch('/users/password', d).then((r) => r.data),
  settings: (d) => api.patch('/users/settings', d).then((r) => r.data),
  block: (id) => api.post(`/users/block/${id}`).then((r) => r.data),
};
export const friendApi = {
  list: () => api.get('/friends').then((r) => r.data),
  received: (params) => api.get('/friends/requests/received', { params }).then((r) => r.data),
  sent: (params) => api.get('/friends/requests/sent', { params }).then((r) => r.data),
  send: (userId) => api.post(`/friends/request/${userId}`).then((r) => r.data),
  accept: (id) => api.patch(`/friends/requests/${id}/accept`).then((r) => r.data),
  reject: (id) => api.patch(`/friends/requests/${id}/reject`).then((r) => r.data),
  cancel: (id) => api.delete(`/friends/requests/${id}/cancel`).then((r) => r.data),
  remove: (id) => api.delete(`/friends/${id}`).then((r) => r.data),
};
export const chatApi = {
  list: () => api.get('/conversations').then((r) => r.data),
  unread: () => api.get('/conversations/unread-count').then((r) => r.data),
  open: (friendId) => api.post('/conversations', { friendId }).then((r) => r.data),
  get: (id) => api.get(`/conversations/${id}`).then((r) => r.data),
  messages: (id, params) => api.get(`/conversations/${id}/messages`, { params }).then((r) => r.data),
  send: (id, body) => api.post(`/conversations/${id}/messages`, body).then((r) => r.data),
  read: (id) => api.patch(`/conversations/${id}/read`).then((r) => r.data),
};
export const notificationApi = {
  list: (params) => api.get('/notifications', { params }).then((r) => r.data),
  read: (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data),
  readAll: () => api.patch('/notifications/read-all').then((r) => r.data),
};
export const callApi = {
  ice: () => api.get('/calls/ice-config').then((r) => r.data),
  history: (params) => api.get('/calls/history', { params }).then((r) => r.data),
};
