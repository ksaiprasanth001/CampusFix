import { supabase } from '../lib/supabase';

const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const TOKEN_STORAGE_KEY = 'campusfix_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function resolveAuthToken() {
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    if (data?.session?.access_token) {
      return data.session.access_token;
    }
  }
  return getStoredToken();
}

export function resolveAssetUrl(assetPath) {
  if (!assetPath) return null;
  if (assetPath.startsWith('http://') || assetPath.startsWith('https://')) {
    return assetPath;
  }
  return `${API_BASE_URL}${assetPath}`;
}

async function request(endpoint, options = {}) {
  const token = await resolveAuthToken();
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error('Unable to connect to the CampusFix server. Please make sure the backend is running.');
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const error = new Error(data?.message || `Request failed with status ${response.status}`);
    error.status = response.status;
    error.errors = data?.errors || null;
    throw error;
  }

  return data;
}

export const authApi = {
  register: (payload) =>
    request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  resetPassword: (payload) =>
    request('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getProfile: () => request('/api/auth/me'),
};

export const profileApi = {
  get: () => request('/api/profile'),
  update: (formData) =>
    request('/api/profile', {
      method: 'PATCH',
      body: formData,
    }),
};

export const notificationsApi = {
  list: () => request('/api/notifications'),
  markRead: (id) =>
    request(`/api/notifications/${id}/read`, {
      method: 'PATCH',
    }),
};

export const adminApi = {
  listUsers: (role = 'all') =>
    request(`/api/admin/users${role && role !== 'all' ? `?role=${encodeURIComponent(role)}` : ''}`),

  createUser: (payload) =>
    request('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateUser: (id, payload) =>
    request(`/api/admin/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  getAnalytics: () => request('/api/admin/analytics'),

  createCategory: (payload) =>
    request('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteCategory: (id) =>
    request(`/api/admin/categories/${id}`, {
      method: 'DELETE',
    }),

  sendNotification: (payload) =>
    request('/api/admin/notifications', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export const issuesApi = {
  getMeta: () => request('/api/issues/meta'),
  getStats: () => request('/api/issues/stats'),

  getMyIssues: (params = {}) => {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.category && params.category !== 'All') query.set('category', params.category);
    if (params.status && params.status !== 'All') query.set('status', params.status);
    if (params.priority && params.priority !== 'All') query.set('priority', params.priority);
    const qs = query.toString();
    return request(`/api/issues/my${qs ? `?${qs}` : ''}`);
  },

  getAllIssues: (params = {}) => {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.category && params.category !== 'All') query.set('category', params.category);
    if (params.status && params.status !== 'All') query.set('status', params.status);
    if (params.priority && params.priority !== 'All') query.set('priority', params.priority);
    const qs = query.toString();
    return request(`/api/issues${qs ? `?${qs}` : ''}`);
  },

  getIssueById: (id) => request(`/api/issues/${id}`),
  refreshImageUrl: (id) => request(`/api/issues/${id}/image-url`),

  createIssue: (formData) =>
    request('/api/issues', {
      method: 'POST',
      body: formData,
    }),

  assignIssue: (id, payload) =>
    request(`/api/issues/${id}/assign`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateStatus: (id, payload) =>
    request(`/api/issues/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  reopenIssue: (id, payload) =>
    request(`/api/issues/${id}/reopen`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  submitFeedback: (id, payload) =>
    request(`/api/issues/${id}/feedback`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteIssue: (id) =>
    request(`/api/issues/${id}`, {
      method: 'DELETE',
    }),
};