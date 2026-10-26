import api from './api';

const unwrap = (res) => (res?.data?.data !== undefined ? res.data.data : res?.data);

export const adminService = {
  // ==========================================
  // 1. THỐNG KÊ DASHBOARD & TỔNG QUAN
  // ==========================================
  getDashboardStats: async () => {
    const response = await api.get('/admin/dashboard/stats');
    return unwrap(response);
  },

  // ==========================================
  // 2. QUẢN LÝ NGƯỜI DÙNG (USERS)
  // ==========================================
  getAllUsers: async (pageOrParams = 0, size = 50) => {
    const params =
      typeof pageOrParams === 'object' && pageOrParams !== null
        ? pageOrParams
        : { page: pageOrParams, size };
    const response = await api.get('/admin/users', { params });
    return unwrap(response);
  },

  getUserById: async (id) => {
    const response = await api.get(`/admin/users/${id}`);
    return unwrap(response);
  },

  toggleUserActiveStatus: async (userId) => {
    const response = await api.patch(`/admin/users/${userId}/toggle-status`);
    return unwrap(response);
  },

  deleteUser: async (userId) => {
    const response = await api.delete(`/admin/users/${userId}`);
    return unwrap(response);
  },

  // ==========================================
  // 3. QUẢN LÝ DOANH NGHIỆP (COMPANIES)
  // ==========================================
  getAllCompanies: async (keywordOrParams = '', status = '', page = 0, size = 50) => {
    const params =
      typeof keywordOrParams === 'object' && keywordOrParams !== null
        ? keywordOrParams
        : { keyword: keywordOrParams, status, page, size };
    const response = await api.get('/admin/companies', { params });
    return unwrap(response);
  },

  getCompanyById: async (id) => {
    const response = await api.get(`/admin/companies/${id}`);
    return unwrap(response);
  },

  approveCompany: async (companyId) => {
    const response = await api.patch(`/admin/companies/${companyId}/approve`);
    return unwrap(response);
  },

  rejectCompany: async (companyId, reason = '') => {
    const response = await api.patch(`/admin/companies/${companyId}/reject`, null, {
      params: { reason },
    });
    return unwrap(response);
  },

  deleteCompany: async (companyId) => {
    const response = await api.delete(`/admin/companies/${companyId}`);
    return unwrap(response);
  },

  // ==========================================
  // 4. QUẢN LÝ TIN TUYỂN DỤNG & KIỂM DUYỆT (JOBS & MODERATION)
  // ==========================================
  getJobs: async (statusOrParams = '', keyword = '', page = 0, size = 50) => {
    const params =
      typeof statusOrParams === 'object' && statusOrParams !== null
        ? statusOrParams
        : { status: statusOrParams, keyword, page, size };
    const response = await api.get('/admin/jobs', { params });
    return unwrap(response);
  },

  getJobById: async (id) => {
    const response = await api.get(`/admin/jobs/${id}`);
    return unwrap(response);
  },

  getModerationJobs: async (pageOrParams = 0, size = 10) => {
    const params =
      typeof pageOrParams === 'object' && pageOrParams !== null
        ? pageOrParams
        : { page: pageOrParams, size };
    const response = await api.get('/admin/moderation/jobs', { params });
    return unwrap(response);
  },

  approveJob: async (jobId) => {
    const response = await api.patch(`/admin/jobs/${jobId}/approve`);
    return unwrap(response);
  },

  rejectJob: async (jobId, reason = '') => {
    const response = await api.patch(`/admin/jobs/${jobId}/reject`, null, {
      params: { reason },
    });
    return unwrap(response);
  },

  deleteJob: async (jobId) => {
    const response = await api.delete(`/admin/jobs/${jobId}`);
    return unwrap(response);
  },

  // ==========================================
  // 5. QUẢN LÝ KỸ NĂNG & DANH MỤC (SKILLS & CATEGORIES)
  // ==========================================
  getAllSkills: async (params = {}) => {
    const response = await api.get('/admin/skills', { params });
    return unwrap(response) || [];
  },

  createSkill: async (skillData) => {
    const response = await api.post('/admin/skills', skillData);
    return unwrap(response);
  },

  updateSkill: async (id, skillData) => {
    const response = await api.put(`/admin/skills/${id}`, skillData);
    return unwrap(response);
  },

  deleteSkill: async (id) => {
    const response = await api.delete(`/admin/skills/${id}`);
    return unwrap(response);
  },

  // ==========================================
  // 6. QUẢN LÝ NHẬT KÝ CHATBOT AI (CHAT LOGS)
  // ==========================================
  getChatLogs: async (keywordOrParams = '', page = 0, size = 50) => {
    const params =
      typeof keywordOrParams === 'object' && keywordOrParams !== null
        ? keywordOrParams
        : { keyword: keywordOrParams, page, size };
    const response = await api.get('/admin/chat-logs', { params });
    return unwrap(response);
  },
};

// Aliases tương thích chéo với adminApi.js
adminService.getUsers = adminService.getAllUsers;
adminService.getCompanies = adminService.getAllCompanies;
adminService.getSkills = adminService.getAllSkills;
adminService.toggleUserStatus = adminService.toggleUserActiveStatus;

export default adminService;