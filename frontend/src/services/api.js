import { getAccessToken, clearAuth } from './auth';

const BASE_URL = process.env.REACT_APP_API_URL || '/api';

const request = async (path, options = {}) => {
  const token = getAccessToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  const response = await fetch(`${BASE_URL}${path}`, { ...options, headers });

  if (response.status === 401) {
    clearAuth();
    window.location.href = '/login';
    throw new Error('Session expired');
  }

  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.error || 'Request failed');
    error.code = data.code;
    error.details = data.details;
    error.status = response.status;
    throw error;
  }
  return data;
};

const get = (path) => request(path, { method: 'GET' });
const post = (path, body) => request(path, { method: 'POST', body: JSON.stringify(body) });
const put = (path, body) => request(path, { method: 'PUT', body: JSON.stringify(body) });
// const del = (path) => request(path, { method: 'DELETE' }); // reserved for future use

export const memberApi = {
  register: (data) => post('/members/register', data),
  verify: (token) => post('/members/verify', { token }),
  login: (email, password) => post('/members/login', { email, password }),
  getProfile: (id) => get(`/members/${id}`),
  updateProfile: (id, data) => put(`/members/${id}`, data),
  getAll: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return get(`/members${qs ? '?' + qs : ''}`);
  },
};

export const subscriptionApi = {
  create: (memberId, planType) => post('/subscriptions/create', { memberId, planType }),
  getMemberSubscriptions: (memberId) => get(`/subscriptions/member/${memberId}`),
  getActive: () => get('/subscriptions/active'),
};

export const productApi = {
  getAll: (available) => get(`/products${available ? '?available=true' : ''}`),
  getById: (id) => get(`/products/${id}`),
  create: (data) => post('/products', data),
  update: (id, data) => put(`/products/${id}`, data),
};

export const orderApi = {
  create: (items) => post('/orders/create', { items }),
  getMemberOrders: (memberId) => get(`/orders/member/${memberId}`),
  getOrder: (orderId) => get(`/orders/${orderId}`),
  updateStatus: (orderId, status, trackingInfo) => put(`/orders/${orderId}`, { status, trackingInfo }),
};

export const analyticsApi = {
  getRevenue: () => get('/analytics/revenue'),
  getInventory: () => get('/analytics/inventory'),
  getMembers: () => get('/analytics/members'),
};
