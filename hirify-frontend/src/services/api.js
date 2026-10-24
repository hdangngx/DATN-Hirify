import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor tự động đính kèm JWT Token từ localStorage (hỗ trợ cả 2 key hirify_access_token và hirify_token)
api.interceptors.request.use(
  (config) => {
    const token =
      localStorage.getItem('hirify_access_token') ||
      localStorage.getItem('hirify_token') ||
      localStorage.getItem('token');

    if (token && token !== 'demo-jwt-token') {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// API Candidate Recommendations
export const getCandidateRecommendations = async (page = 0, size = 10) => {
  const response = await api.get('/candidate/recommendations', {
    params: { page, size },
  });
  return response.data; // Trả về ApiResponse { success, message, data }
};

export default api;