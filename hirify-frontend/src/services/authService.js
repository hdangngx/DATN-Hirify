// src/services/authService.js
import api from './api';

const unwrap = (res) => (res?.data?.data !== undefined ? res.data.data : res?.data);

export const authService = {
  // 1. Đăng ký tài khoản
  register: async (registerData) => {
    const payload = {
      email: registerData.email.trim(),
      password: registerData.password,
      fullName: registerData.fullName.trim(),
      role: registerData.role || 'ROLE_CANDIDATE',
    };
    return await api.post('/auth/register', payload);
  },

  // 2. Đăng nhập hệ thống
  login: async (credentials) => {
    const response = await api.post('/auth/login', {
      email: credentials.email.trim(),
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
    return response;
  },

  // 3. Lấy thông tin tài khoản hiện tại (/me)
  getCurrentUser: async () => {
    return await api.get('/auth/me');
  },

  // 4. Đăng xuất
  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      console.warn('Lỗi đăng xuất phía backend:', error);
    } finally {
      localStorage.removeItem('hirify_access_token');
      localStorage.removeItem('hirify_refresh_token');
      localStorage.removeItem('hirify_token');
      localStorage.removeItem('hirify_user');
      sessionStorage.removeItem('hirify_access_token');
    }
  },

  // 5. Cấp lại token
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

  // ==========================================
  // LUỒNG QUÊN & ĐẶT LẠI MẬT KHẨU
  // ==========================================
  forgotPassword: async (email) => {
    const response = await api.post('/auth/forgot-password', { email: email.trim() });
    return unwrap(response);
  },

  resendPasswordOtp: async (email) => {
    const response = await api.post('/auth/resend-password-otp', { email: email.trim() });
    return unwrap(response);
  },

  verifyOtp: async (email, otp) => {
    const response = await api.post('/auth/verify-otp', {
      email: email.trim(),
      otp: otp.trim(),
    });
    return unwrap(response);
  },

  resetPassword: async (resetSessionToken, newPassword) => {
    const response = await api.post('/auth/reset-password', {
      resetSessionToken,
      newPassword,
    });
    return unwrap(response);
  },

  // ==========================================
  // 9. ĐỔI MẬT KHẨU CHO TÀI KHOẢN ĐANG ĐĂNG NHẬP (MỚI)
  // ==========================================
  changePassword: async ({ currentPassword, newPassword }) => {
    const response = await api.post('/auth/change-password', {
      currentPassword,
      newPassword,
    });
    return unwrap(response);
  },

  verifyRegistrationOtp: async (email, otp) => {
    const response = await api.post('/auth/verify-registration-otp', {
      email: email.trim(),
      otp: otp.trim(),
    });
    return unwrap(response);
  },

  resendRegistrationOtp: async (email) => {
    const response = await api.post('/auth/resend-registration-otp', { email: email.trim() });
    return unwrap(response);
  },
};

export const loginApi = authService.login;
export const registerApi = authService.register;
export const getMeApi = authService.getCurrentUser;
export const logoutApi = authService.logout;
export const refreshTokenApi = authService.refreshToken;
export default authService;