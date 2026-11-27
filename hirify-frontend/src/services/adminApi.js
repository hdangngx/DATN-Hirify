import api from './api.js'

const adminApi = {
  // ==========================================
  // 1. THỐNG KÊ DASHBOARD (Dashboard & Analytics)
  // ==========================================
  getDashboardStats: async () => {
    const response = await api.get('/admin/dashboard/stats')
    return response.data?.data || response.data
  },

  getAnalyticsData: async (params) => {
    const response = await api.get('/admin/dashboard/analytics', { params })
    return response.data?.data || response.data
  },

  // ==========================================
  // 2. QUẢN LÝ DOANH NGHIỆP (Companies Management)
  // ==========================================
  // Lấy danh sách doanh nghiệp (Trả về nguyên response Axios để Component tự giải mã Page<T>)
  getCompanies: async (params) => {
    const response = await api.get('/admin/companies', { params })
    return response
  },

  getCompanyById: async (id) => {
    const response = await api.get(`/admin/companies/${id}`)
    return response.data?.data || response.data
  },

  approveCompany: async (companyId) => {
    const response = await api.patch(`/admin/companies/${companyId}/approve`)
    return response.data
  },

  rejectCompany: async (companyId, reason) => {
    const response = await api.patch(`/admin/companies/${companyId}/reject`, null, {
      params: { reason },
    })
    return response.data
  },

  deleteCompany: async (companyId) => {
    const response = await api.delete(`/admin/companies/${companyId}`)
    return response.data
  },

  updateCompanyStatus: async (companyId, status) => {
    const response = await api.patch(`/admin/companies/${companyId}/status`, { status })
    return response.data
  },

  // ==========================================
  // 3. QUẢN LÝ NGƯỜI DÙNG (Users Management)
  // ==========================================
  // Hỗ trợ cả 2 cách truyền: getUsers({ page, size }) HOẶC getUsers(page, size)
  getUsers: async (pageOrParams = 0, size = 50) => {
    const params =
      typeof pageOrParams === 'object' && pageOrParams !== null
        ? pageOrParams
        : { page: pageOrParams, size }
    const response = await api.get('/admin/users', { params })
    const pageData = response.data?.data || response.data
    return {
      ...response,
      ...pageData,
      content: pageData?.content || [],
      data: response.data,
    }
  },

  getUserById: async (id) => {
    const response = await api.get(`/admin/users/${id}`)
    return response.data?.data || response.data
  },

  createUser: async (userData) => {
    const response = await api.post('/admin/users', userData)
    return response.data
  },

  updateUser: async (id, userData) => {
    const response = await api.put(`/admin/users/${id}`, userData)
    return response.data
  },

  toggleUserStatus: async (userId) => {
    const response = await api.patch(`/admin/users/${userId}/toggle-status`)
    return response.data
  },

  deleteUser: async (userId) => {
    const response = await api.delete(`/admin/users/${userId}`)
    return response.data
  },

  // ==========================================
  // 4. QUẢN LÝ BÀI TUYỂN DỤNG (Jobs Management)
  // ==========================================
  // Hỗ trợ cả 2 cách truyền: getJobs(paramsObject) HOẶC getJobs(page, size)
  getJobs: async (pageOrParams = 0, size = 50) => {
    const params =
      typeof pageOrParams === 'object' && pageOrParams !== null
        ? pageOrParams
        : { page: pageOrParams, size }
    const response = await api.get('/admin/jobs', { params })
    const pageData = response.data?.data || response.data
    return {
      ...response,
      ...pageData,
      content: pageData?.content || [],
      data: response.data,
    }
  },

  getJobById: async (id) => {
    const response = await api.get(`/admin/jobs/${id}`)
    return response.data?.data || response.data
  },

  approveJob: async (jobId) => {
    const response = await api.patch(`/admin/jobs/${jobId}/approve`)
    return response.data
  },

  rejectJob: async (jobId, reason) => {
    const response = await api.patch(`/admin/jobs/${jobId}/reject`, null, {
      params: { reason },
    })
    return response.data
  },

  toggleJobStatus: async (jobId) => {
    const response = await api.patch(`/admin/jobs/${jobId}/toggle-status`)
    return response.data
  },

  deleteJob: async (jobId) => {
    const response = await api.delete(`/admin/jobs/${jobId}`)
    return response.data
  },

  // ==========================================
  // 4.1. KIỂM DUYỆT HYBRID ML (Hybrid Moderation)
  // ==========================================
  getHybridModerationJobs: async (params = {}, { signal } = {}) => {
    const response = await api.get('/admin/moderation/jobs/hybrid', { params, signal })
    return response.data?.data ?? response.data
  },

  getHybridModerationSummary: async ({ signal } = {}) => {
    const response = await api.get('/admin/moderation/jobs/hybrid/summary', { signal })
    return response.data?.data ?? response.data
  },

  getHybridModerationJobDetail: async (jobId, { signal } = {}) => {
    const response = await api.get(`/admin/moderation/jobs/hybrid/${jobId}`, { signal })
    return response.data?.data ?? response.data
  },

  getJobHybridModeration: async (jobId, { signal } = {}) => {
    const response = await api.get(`/admin/moderation/jobs/${jobId}/hybrid`, { signal })
    return response.data?.data ?? response.data
  },

  analyzeJobHybridModeration: async (jobId) => {
    const response = await api.post(`/admin/moderation/jobs/${jobId}/hybrid`)
    return response.data?.data ?? response.data
  },

  // ==========================================
  // 5. QUẢN LÝ KỸ NĂNG (Skills Management)
  // ==========================================
  getSkills: async (params) => {
    const response = await api.get('/admin/skills', { params })
    return response.data?.data || response.data
  },

  createSkill: async (skillData) => {
    const response = await api.post('/admin/skills', skillData)
    return response.data
  },

  updateSkill: async (id, skillData) => {
    const response = await api.put(`/admin/skills/${id}`, skillData)
    return response.data
  },

  deleteSkill: async (id) => {
    const response = await api.delete(`/admin/skills/${id}`)
    return response.data
  },

  // ==========================================
  // 6. QUẢN LÝ DANH MỤC NGÀNH NGHỀ (Categories)
  // ==========================================
  getCategories: async (params) => {
    const response = await api.get('/admin/categories', { params })
    return response.data?.data || response.data
  },

  // ==========================================
  // 7. QUẢN LÝ ỨNG TUYỂN (Applications Overview)
  // ==========================================
  getApplications: async (params) => {
    const response = await api.get('/admin/applications', { params })
    return response
  },

  // ==========================================
  // 8. XÁC MINH DOANH NGHIỆP (Step 9.7 R07/R08)
  // ==========================================
  getJobCompanyVerification: async (jobId, config = {}) => {
    const response = await api.get(`/admin/moderation/jobs/${jobId}/company-verification`, config)
    return response.data?.data ?? response.data
  },

  refreshJobCompanyVerification: async (jobId, config = {}) => {
    const response = await api.post(`/admin/moderation/jobs/${jobId}/company-verification/refresh`, {}, config)
    return response.data?.data ?? response.data
  },
}

export default adminApi