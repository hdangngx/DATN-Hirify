import api from './api'

const adminApi = {
  getDashboardStats: async () => {
    const res = await api.get('/admin/dashboard/stats')
    return res.data?.data || res.data
  },

  getUsers: async (page = 0, size = 50) => {
    const res = await api.get(`/admin/users?page=${page}&size=${size}`)
    return res.data?.data || res.data
  },

  toggleUserStatus: async (userId) => {
    const res = await api.patch(`/admin/users/${userId}/toggle-status`)
    return res.data?.data || res.data
  },

  getCompanies: async (page = 0, size = 50) => {
    const res = await api.get(`/admin/companies?page=${page}&size=${size}`)
    return res.data?.data || res.data
  },

  getJobs: async (page = 0, size = 50) => {
    const res = await api.get(`/admin/jobs?page=${page}&size=${size}`)
    return res.data?.data || res.data
  },

  getSkills: async () => {
    const res = await api.get('/admin/skills')
    return res.data?.data || res.data
  },

  createSkill: async (skillData) => {
    const res = await api.post('/admin/skills', skillData)
    return res.data?.data || res.data
  },

  updateSkill: async (id, skillData) => {
    const res = await api.put(`/admin/skills/${id}`, skillData)
    return res.data?.data || res.data
  },

  deleteSkill: async (id) => {
    const res = await api.delete(`/admin/skills/${id}`)
    return res.data?.data || res.data
  },

  approveJob: async (jobId) => {
    const res = await api.patch(`/admin/moderation/jobs/${jobId}/approve`)
    return res.data?.data || res.data
  },

  rejectJob: async (jobId, reason) => {
    const res = await api.patch(`/admin/moderation/jobs/${jobId}/reject?reason=${encodeURIComponent(reason)}`)
    return res.data?.data || res.data
  },
}

export default adminApi