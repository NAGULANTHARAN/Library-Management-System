import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor to attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('lms_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

let refreshPromise = null;

// Response interceptor to refresh expired access token or clear invalid session
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const reqUrl = originalRequest?.url || '';

    const isAuthRoute =
      reqUrl.includes('/auth/login') ||
      reqUrl.includes('/auth/register') ||
      reqUrl.includes('/auth/refresh');

    if (status === 401 && !isAuthRoute && !originalRequest._retry) {
      const refreshToken = localStorage.getItem('lms_refresh_token');
      if (refreshToken) {
        originalRequest._retry = true;
        try {
          if (!refreshPromise) {
            refreshPromise = axios
              .post(`${baseURL}/auth/refresh`, { refreshToken })
              .finally(() => {
                refreshPromise = null;
              });
          }
          const refreshRes = await refreshPromise;
          if (refreshRes.data?.success && refreshRes.data?.token) {
            localStorage.setItem('lms_token', refreshRes.data.token);
            if (refreshRes.data.refreshToken) {
              localStorage.setItem('lms_refresh_token', refreshRes.data.refreshToken);
            }
            originalRequest.headers.Authorization = `Bearer ${refreshRes.data.token}`;
            return api(originalRequest);
          }
        } catch {
          // Refresh failed -> fall through to clearing session
        }
      }

      localStorage.removeItem('lms_token');
      localStorage.removeItem('lms_refresh_token');
      localStorage.removeItem('lms_user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

export default api;
