import axios from 'axios';

/**
 * Khởi tạo Axios Instance cấu hình chung cho toàn hệ thống Hirify
 */
const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // Timeout sau 10 giây
});

// Interceptor cho Request: Tự động đính kèm Token xác thực vào Header
axiosClient.interceptors.request.use(
  (config) => {
    const token =
      localStorage.getItem('hirify_access_token') ||
      localStorage.getItem('hirify_token') ||
      localStorage.getItem('token') ||
      sessionStorage.getItem('hirify_access_token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Interceptor cho Response: Xử lý dữ liệu trả về và phản hồi lỗi từ Backend
axiosClient.interceptors.response.use(
  (response) => {
    // Trả về trực tiếp response.data nếu có
    if (response && response.data !== undefined) {
      return response.data;
    }
    return response;
  },
  (error) => {
    if (error.response) {
      // Xử lý lỗi 401 Unauthorized
      if (error.response.status === 401) {
        console.warn('Phiên làm việc hết hạn hoặc không có quyền truy cập.');
      }
      // Xử lý lỗi 403 Forbidden
      if (error.response.status === 403) {
        console.error('Bạn không có quyền thực hiện thao tác này.');
      }
    }
    return Promise.reject(error);
  }
);

export default axiosClient;