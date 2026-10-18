import axios from 'axios'

// Lấy VITE_API_BASE_URL từ env, mặc định trỏ chuẩn vào /api/v1
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Bắt Token gửi kèm mọi Request
api.interceptors.request.use(
  (config) => {
    // Ưu tiên lấy hirify_access_token từ AuthContext/localStorage
    const token =
      localStorage.getItem('hirify_access_token') ||
      localStorage.getItem('hirify_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Xử lý khi Token hết hạn (401)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('hirify_access_token')
      localStorage.removeItem('hirify_user')
    }
    return Promise.reject(error)
  }
)

export default api