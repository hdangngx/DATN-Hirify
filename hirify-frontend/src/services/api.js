// src/services/api.js
import axios from 'axios';

const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

const getStoredAccessToken = () => {
  return (
    localStorage.getItem('hirify_access_token') ||
    localStorage.getItem('hirify_token')
  );
};

const getStoredRefreshToken = () => {
  return localStorage.getItem('hirify_refresh_token');
};

export const clearAllTokens = () => {
  localStorage.removeItem('hirify_access_token');
  localStorage.removeItem('hirify_refresh_token');
  localStorage.removeItem('hirify_token');
  localStorage.removeItem('hirify_user');
  sessionStorage.removeItem('hirify_access_token');
};

// 1. Request Interceptor: Gắn Bearer Token
api.interceptors.request.use(
  (config) => {
    const token = getStoredAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// 2. Response Interceptor: Xử lý 401 (Refresh Token) & 403 (Forbidden)
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    const isAuthEndpoint =
      originalRequest?.url?.includes('/auth/login') ||
      originalRequest?.url?.includes('/auth/refresh') ||
      originalRequest?.url?.includes('/auth/register') ||
      originalRequest?.url?.includes('/auth/forgot-password') ||
      originalRequest?.url?.includes('/auth/resend-password-otp') ||
      originalRequest?.url?.includes('/auth/verify-otp') ||
      originalRequest?.url?.includes('/auth/verify-registration-otp') ||
      originalRequest?.url?.includes('/auth/resend-registration-otp') ||
      originalRequest?.url?.includes('/auth/reset-password');

    // Xử lý 403 Forbidden tập trung
    if (error.response?.status === 403) {
      console.error('[API 403] Không có quyền truy cập hoặc tài khoản bị khóa.');
    }

    // Xử lý 401 Unauthorized và tự động refresh token
    if (error.response?.status === 401 && !originalRequest._retry && !isAuthEndpoint) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = getStoredRefreshToken();

      if (!refreshToken) {
        isRefreshing = false;
        clearAllTokens();
        if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }

      try {
        const refreshEndpoint = API_BASE_URL.endsWith('/v1')
          ? `${API_BASE_URL}/auth/refresh`
          : `${API_BASE_URL}/v1/auth/refresh`;

        const response = await axios.post(refreshEndpoint, { refreshToken });
        const resData = response.data;
        const newAccessToken = resData?.accessToken || resData?.data?.accessToken;
        const newRefreshToken = resData?.refreshToken || resData?.data?.refreshToken;

        if (newAccessToken) {
          localStorage.setItem('hirify_access_token', newAccessToken);
          localStorage.setItem('hirify_token', newAccessToken);
          if (newRefreshToken) {
            localStorage.setItem('hirify_refresh_token', newRefreshToken);
          }
          api.defaults.headers.common['Authorization'] = `Bearer ${newAccessToken}`;
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          processQueue(null, newAccessToken);
          return api(originalRequest);
        } else {
          throw new Error('Không nhận được token mới.');
        }
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        clearAllTokens();
        if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;