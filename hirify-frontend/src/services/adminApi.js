import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1'

const adminAxios = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

adminAxios.interceptors.request.use((config) => {
  const token = localStorage.getItem('hirify_access_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config;
})

const adminApi = {
  getDashboardStats: async () => {
    const res = await adminAxios.get('/admin/dashboard')
    return res.data?.data
  },
  getUsers: async (page = 0, size = 10) => {
    const res = await adminAxios.get(`/admin/users?page=${page}&size=${size}`)
    return res.data?.data
  },
  toggleUserStatus: async (id) => {
    const res = await adminAxios.patch(`/admin/users/${id}/toggle-status`)
    return res.data?.data
  },
  getSkills: async () => {
    const res = await adminAxios.get('/candidate/skills')
    return res.data?.data
  },
  createSkill: async (data) => {
    const res = await adminAxios.post('/admin/skills', data)
    return res.data?.data
  },
  updateSkill: async (id, data) => {
    const res = await adminAxios.put(`/admin/skills/${id}`, data)
    return res.data?.data
  },
  deleteSkill: async (id) => {
    const res = await adminAxios.delete(`/admin/skills/${id}`)
    return res.data?.data
  },
  getJobs: async (page = 0, size = 10) => {
    const res = await adminAxios.get(`/admin/moderation/jobs?page=${page}&size=${size}`)
    return res.data?.data
  },
  approveJob: async (jobId) => {
    const res = await adminAxios.patch(`/admin/moderation/jobs/${jobId}/approve`)
    return res.data?.data
  },
  rejectJob: async (jobId, reason) => {
    const res = await adminAxios.patch(`/admin/moderation/jobs/${jobId}/reject?reason=${encodeURIComponent(reason)}`)
    return res.data?.data
  },
}

export default adminApi