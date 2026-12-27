import { demo } from './demo.js';

export const TOKEN_KEY = 'postler_token';
export const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '') || '/api';
export const FORCE_DEMO = String(import.meta.env.VITE_DEMO_MODE || '').toLowerCase() === 'true';

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable */
  }
}

export function isDemoMode() {
  return FORCE_DEMO || getToken() === 'demo-token';
}

/** Network failure or an unavailable DB → offer the built-in demo instead. */
function isBackendUnavailable(error) {
  return !error?.status || error.code === 'DATABASE_UNAVAILABLE';
}

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { Accept: 'application/json' };
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Could not reach the Postler API. Check your connection or start the server.');
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const err = data?.error || {};
    throw new ApiError(response.status, err.code || `HTTP_${response.status}`, err.message || 'Something went wrong. Please try again.', err.details);
  }

  return data;
}

async function enterDemo(payload, mode) {
  const result = mode === 'register' ? demo.register(payload) : demo.login(payload);
  setToken('demo-token');
  return result;
}

/* ───────────────────────────────── Auth ────────────────────────────────── */

export const authApi = {
  async login(payload) {
    if (FORCE_DEMO) return enterDemo(payload, 'login');
    try {
      return await request('/auth/login', { method: 'POST', body: payload, auth: false });
    } catch (error) {
      if (isBackendUnavailable(error)) return enterDemo(payload, 'login');
      throw error;
    }
  },

  async register(payload) {
    if (FORCE_DEMO) return enterDemo(payload, 'register');
    try {
      return await request('/auth/register', { method: 'POST', body: payload, auth: false });
    } catch (error) {
      if (isBackendUnavailable(error)) return enterDemo(payload, 'register');
      throw error;
    }
  },

  async me() {
    if (isDemoMode()) return demo.me();
    return request('/auth/me');
  },

  async updateMe(payload) {
    if (isDemoMode()) return demo.updateMe(payload);
    return request('/auth/me', { method: 'PATCH', body: payload });
  },
};

/* ─────────────────────────────── Dashboard ─────────────────────────────── */

export const dashboardApi = {
  get: async () => (isDemoMode() ? demo.dashboard() : request('/dashboard')),
};

/* ─────────────────────────────── Accounts ──────────────────────────────── */

export const accountsApi = {
  list: async () => (isDemoMode() ? demo.accountsList() : request('/accounts')),
  sync: async () => {
    if (isDemoMode()) return demo.accountsList();
    return request('/accounts/sync', { method: 'POST' });
  },
  connect: async (platform) => {
    if (isDemoMode()) return demo.connectAccount(platform);
    return request('/accounts/connect', { method: 'POST', body: { platform } });
  },
  disconnect: async (id) => {
    if (isDemoMode()) return demo.disconnectAccount(id);
    return request(`/accounts/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};

/* ───────────────────────────────── Posts ───────────────────────────────── */

export const postsApi = {
  list: async () => (isDemoMode() ? demo.postsList() : request('/posts')),
  create: async (payload) => (isDemoMode() ? demo.createPost(payload) : request('/posts', { method: 'POST', body: payload })),
  async cancel(id) {
    if (isDemoMode()) return demo.cancelPost(id);
    return request(`/posts/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
  async uploadMedia(file) {
    if (isDemoMode()) return demo.uploadMedia(file);
    const form = new FormData();
    form.append('file', file);
    return request('/posts/media/upload', { method: 'POST', body: form });
  },
};

/* ─────────────────────────────────── AI ────────────────────────────────── */

export const aiApi = {
  generate: async (payload) => (isDemoMode() ? demo.generate(payload) : request('/ai/generate', { method: 'POST', body: payload })),
  async generations(limit = 12) {
    if (isDemoMode()) return demo.generations();
    return request(`/ai/generations?limit=${encodeURIComponent(limit)}`);
  },
  async deleteGeneration(id) {
    if (isDemoMode()) return demo.deleteGeneration(id);
    return request(`/ai/generations/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};

/* ──────────────────────────────── Payments ─────────────────────────────── */

export const paymentsApi = {
  plans: async () => {
    if (isDemoMode()) return demo.payments.plans();
    return request('/payments/plans', { auth: false });
  },
  createOrder: async (plan) => {
    if (isDemoMode()) return demo.payments.createOrder(plan);
    return request('/payments/create-order', { method: 'POST', body: { plan } });
  },
  verify: async (payload) => {
    if (isDemoMode()) return demo.payments.verify(payload);
    return request('/payments/verify', { method: 'POST', body: payload });
  },
  trial: async () => {
    if (isDemoMode()) return demo.payments.trial();
    return request('/payments/trial', { method: 'POST' });
  },
};
