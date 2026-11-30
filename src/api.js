import axios from 'axios';

let rawBaseUrl = import.meta.env.VITE_API_URL || '/api';
rawBaseUrl = rawBaseUrl.replace(/\/+$/, '');
if (!rawBaseUrl.endsWith('/api')) {
  rawBaseUrl = `${rawBaseUrl}/api`;
}

const api = axios.create({
  // Use normalized environment variable if deployed, otherwise fallback to local proxy
  baseURL: rawBaseUrl,
});

const TOKEN_KEY = 'varman_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
}

export function storeAuthToken(token, remember = true) {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  if (!token) return;
  if (remember) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    sessionStorage.setItem(TOKEN_KEY, token);
  }
}

export function clearStoredToken() {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
}

// Interceptor to inject JWT token
api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor to handle 401 Unauthorized: clear stale token without breaking public pages
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      clearStoredToken();
      // Note: Do NOT force window.location.href = '/login' here,
      // as it breaks public routes like the Landing Page ('/').
      // ProtectedRoute handles redirecting to '/login' for protected routes.
    }
    return Promise.reject(error);
  }
);

export default api;
