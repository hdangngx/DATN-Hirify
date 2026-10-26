import api from './api';

// Hàm tiện ích chuẩn hóa bóc tách dữ liệu phản hồi
const unwrap = (res) => (res?.data?.data !== undefined ? res.data.data : res?.data);

export const authService = {
  // 1. Đăng ký tài khoản mới (Mặc định ROLE_CANDIDATE nếu không chỉ định)
  register: async (registerData) => {
    const payload = {
      email: registerData.email,
      password: registerData.password,
      fullName: registerData.fullName,
      role: registerData.role || 'ROLE_CANDIDATE',
    };
    const response = await api.post('/auth/register', payload);
    return response;
  },

  // 2. Đăng nhập hệ thống & tự động lưu token vào localStorage
  login: async (credentials) => {
    const response = await api.post('/auth/login', {
      email: credentials.email,
      password: credentials.password,
    });
    const resData = response.data;
    const token = resData?.accessToken || resData?.data?.accessToken;
    const refreshToken = resData?.refreshToken || resData?.data?.refreshToken;

    if (token) {
      localStorage.setItem('hirify_access_token', token);
      localStorage.setItem('hirify_token', token);
    }
    if (refreshToken) {
      localStorage.setItem('hirify_refresh_token', refreshToken);
    }
    // Trả về đối tượng vừa có accessToken vừa giữ nguyên response.data cho AuthContext
    return response;
  },

  // 3. Lấy thông tin người dùng đang đăng nhập (/me)
  getCurrentUser: async () => {
    const response = await api.get('/auth/me');
    return response;
  },

  // 4. Đăng xuất và dọn dẹp toàn bộ dữ liệu phiên đăng nhập
  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      console.warn('Lỗi khi gọi API logout backend:', error);
    } finally {
      localStorage.removeItem('hirify_access_token');
      localStorage.removeItem('hirify_refresh_token');
      localStorage.removeItem('hirify_token');
      localStorage.removeItem('hirify_user');
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('jobspace_user');
      localStorage.removeItem('jobspace_token');
      sessionStorage.removeItem('hirify_access_token');
    }
  },

  // 5. Cấp lại Access Token từ Refresh Token
  refreshToken: async (refreshToken) => {
    const response = await api.post('/auth/refresh', { refreshToken });
    const data = unwrap(response);
    const newAccessToken = data?.accessToken || response.data?.accessToken;
    if (newAccessToken) {
      localStorage.setItem('hirify_access_token', newAccessToken);
      localStorage.setItem('hirify_token', newAccessToken);
    }
    return response.data;
  },
};

// Aliases tương thích ngược với cách import trong AuthContext.jsx & Register.jsx
export const loginApi = authService.login;
export const registerApi = authService.register;
export const getMeApi = authService.getCurrentUser;
export const logoutApi = authService.logout;
export const refreshTokenApi = authService.refreshToken;

export default authService;