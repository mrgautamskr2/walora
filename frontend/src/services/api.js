import axios from 'axios';

export const TOKEN_KEY = 'walora_token';
export const USER_KEY = 'walora_user';

// In development Vite proxies /api -> http://localhost:5000.
// For a deployed frontend, set VITE_API_URL (e.g. https://your-api.onrender.com/api).
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token && !config.skipAuth) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const isAuthEndpoint = (url = '') =>
  url.includes('/auth/login') ||
  url.includes('/auth/register') ||
  url.includes('/auth/forgot-password') ||
  url.includes('/auth/reset-password');

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const data = error.response?.data;

    if (status === 401 && !isAuthEndpoint(url)) {
      window.dispatchEvent(new CustomEvent('walora:unauthorized'));
    }

    let message = data?.message;
    if (!message) {
      if (error.code === 'ECONNABORTED') message = 'The request timed out. Please try again.';
      else if (!error.response) message = 'Unable to reach the server. Please make sure the backend is running.';
      else message = 'Something went wrong. Please try again.';
    }

    const normalized = new Error(message);
    normalized.status = status || 0;
    normalized.errors = data?.errors || null;
    normalized.isApiError = true;
    return Promise.reject(normalized);
  }
);

export default api;
