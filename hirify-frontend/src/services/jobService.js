import api from './api';

const unwrap = (res) => (res?.data?.data !== undefined ? res.data.data : res?.data);

export const jobService = {
  // ==========================================
  // 1. KÊNH CÔNG KHAI (PUBLIC JOBS & SEARCH)
  // ==========================================
  // Tìm kiếm và Lọc đa tiêu chí: keyword, location, category, jobTypes, minSalary, maxSalary, page, size, sortBy, sortDir
  filterJobs: async (params = {}) => {
    const queryParams = { ...params };
    // Chuẩn hóa jobTypes dạng mảng sang định dạng Backend chấp nhận
    if (Array.isArray(queryParams.jobTypes) && queryParams.jobTypes.length > 0) {
      queryParams.jobTypes = queryParams.jobTypes.join(',');
    }
    const response = await api.get('/jobs', { params: queryParams });
    return unwrap(response);
  },

  // Xem chi tiết công việc theo ID
  getJobById: async (id) => {
    const response = await api.get(`/jobs/${id}`);
    return unwrap(response);
  },

  // Danh sách việc làm đã xuất bản (PUBLISHED) của 1 công ty
  getPublishedJobsByCompany: async (companyId, page = 0, size = 10) => {
    const params = typeof page === 'object' && page !== null ? page : { page, size };
    const response = await api.get(`/companies/${companyId}/jobs`, { params });
    return unwrap(response);
  },

  // ==========================================
  // 2. KÊNH NHÀ TUYỂN DỤNG (RECRUITER JOBS)
  // ==========================================
  getCompanyJobs: async (companyId, page = 0, size = 10) => {
    const params = typeof page === 'object' && page !== null ? page : { page, size };
    const response = await api.get(`/recruiter/companies/${companyId}/jobs`, { params });
    return unwrap(response);
  },

  getCompanyJob: async (companyId, jobId) => {
    const response = await api.get(`/recruiter/companies/${companyId}/jobs/${jobId}`);
    return unwrap(response);
  },

  createJob: async (companyId, jobData) => {
    const response = await api.post(`/recruiter/companies/${companyId}/jobs`, jobData);
    return unwrap(response);
  },

  updateJob: async (companyId, jobId, jobData) => {
    const response = await api.put(`/recruiter/companies/${companyId}/jobs/${jobId}`, jobData);
    return unwrap(response);
  },

  closeJob: async (companyId, jobId) => {
    const response = await api.patch(`/recruiter/companies/${companyId}/jobs/${jobId}/close`);
    return unwrap(response);
  },

  publishJob: async (companyId, jobId) => {
    const response = await api.patch(`/recruiter/companies/${companyId}/jobs/${jobId}/publish`);
    return unwrap(response);
  },

  deleteJob: async (companyId, jobId) => {
    const response = await api.delete(`/recruiter/companies/${companyId}/jobs/${jobId}`);
    return unwrap(response);
  },

  // Gợi ý ứng viên phù hợp cho 1 bài đăng tuyển dụng (Recruiter AI Matching)
  getRecommendedCandidatesForJob: async (companyId, jobId, page = 0, size = 10) => {
    const params = typeof page === 'object' && page !== null ? page : { page, size };
    const response = await api.get(
      `/recruiter/companies/${companyId}/jobs/${jobId}/recommended-candidates`,
      { params }
    );
    return unwrap(response);
  },
};

// Aliases tương thích với publicJobService.js
jobService.getJobs = jobService.filterJobs;

export default jobService;