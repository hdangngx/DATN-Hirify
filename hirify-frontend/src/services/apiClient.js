import axios from 'axios'

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Tự động gắn JWT Token vào Header của các Request
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('hirify_access_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Xử lý chung các phản hồi lỗi từ Server
apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Xóa phiên làm việc khi Token hết hạn
      localStorage.removeItem('hirify_access_token')
      localStorage.removeItem('hirify_user')
    }
    return Promise.reject(error)
  }
)

export default apiClient