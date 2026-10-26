import axios from 'axios';

// 1. Cấu hình baseURL lấy từ biến môi trường Vite hoặc mặc định http://localhost:8080/api/v1
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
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

// Hàm tiện ích hỗ trợ đọc token ưu tiên mọi biến thể khóa đã dùng trong dự án
const getStoredAccessToken = () => {
  return (
    localStorage.getItem('hirify_access_token') ||
    localStorage.getItem('hirify_token') ||
    localStorage.getItem('accessToken') ||
    sessionStorage.getItem('hirify_access_token')
  );
};

const getStoredRefreshToken = () => {
  return (
    localStorage.getItem('hirify_refresh_token') ||
    localStorage.getItem('refreshToken')
  );
};

// Hàm dọn dẹp sạch toàn bộ khóa phiên khi đăng xuất hoặc Refresh Token thất bại
const clearAllTokens = () => {
  localStorage.removeItem('hirify_access_token');
  localStorage.removeItem('hirify_refresh_token');
  localStorage.removeItem('hirify_token');
  localStorage.removeItem('hirify_user');
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('jobspace_user');
  localStorage.removeItem('jobspace_token');
  sessionStorage.removeItem('hirify_access_token');
};

// =========================================================================
// 1. REQUEST INTERCEPTOR: Tự động gắn Token Authorization Bearer động
// =========================================================================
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

// =========================================================================
// 2. RESPONSE INTERCEPTOR: Tự động xử lý Refresh Token khi gặp lỗi HTTP 401
// =========================================================================
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Tránh lặp vô tận nếu chính endpoint login hoặc refresh trả về 401
    const isAuthEndpoint =
      originalRequest?.url?.includes('/auth/login') ||
      originalRequest?.url?.includes('/auth/refresh') ||
      originalRequest?.url?.includes('/auth/register');

    if (error.response?.status === 401 && !originalRequest._retry && !isAuthEndpoint) {
      // Nếu đang trong tiến trình refresh thì xếp request này vào hàng đợi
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

      // Nếu không có refresh token -> Đăng xuất và đưa về /login
      if (!refreshToken) {
        isRefreshing = false;
        clearAllTokens();
        if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }

      try {
        // Đảm bảo đường dẫn chính xác tới endpoint /auth/refresh của backend
        const refreshEndpoint = API_BASE_URL.endsWith('/v1')
          ? `${API_BASE_URL}/auth/refresh`
          : `${API_BASE_URL}/v1/auth/refresh`;

        const response = await axios.post(refreshEndpoint, {
          refreshToken: refreshToken,
        });

        // Backend trả về AuthResponse: { accessToken, refreshToken, message } hoặc bọc trong data
        const resData = response.data;
        const newAccessToken =
          resData?.accessToken ||
          resData?.data?.accessToken ||
          resData?.token;
        const newRefreshToken =
          resData?.refreshToken ||
          resData?.data?.refreshToken;

        if (newAccessToken) {
          // Cập nhật đồng bộ tất cả các key lưu trữ đang dùng trong hệ thống
          localStorage.setItem('hirify_access_token', newAccessToken);
          localStorage.setItem('hirify_token', newAccessToken);

          if (newRefreshToken) {
            localStorage.setItem('hirify_refresh_token', newRefreshToken);
          }

          // Cập nhật header mặc định
          api.defaults.headers.common['Authorization'] = `Bearer ${newAccessToken}`;
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

          // Giải phóng hàng đợi cho các request tiếp theo
          processQueue(null, newAccessToken);

          return api(originalRequest);
        } else {
          throw new Error('Không nhận được Access Token mới từ máy chủ');
        }
      } catch (refreshError) {
        // Nếu refresh thất bại -> reject toàn bộ queue, xóa token và chuyển trang đăng nhập
        processQueue(refreshError, null);
        clearAllTokens();
        if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;