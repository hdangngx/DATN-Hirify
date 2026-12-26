import api from './api.js';

const unwrap = (res) => (res?.data?.data !== undefined ? res.data.data : res?.data);

export const jobService = {
  // ==========================================
  // KÊNH NHÀ TUYỂN DỤNG (RECRUITER JOBS)
  // ==========================================
  getCompanyJobs: async (companyId, page = 0, size = 10) => {
    if (!companyId || companyId === 'undefined') {
      throw new Error('Vui lòng chọn hoặc tạo công ty trước khi tải danh sách công việc.');
    }
    const params = typeof page === 'object' && page !== null ? page : { page, size };
    const response = await api.get(`/recruiter/companies/${companyId}/jobs`, { params });
    return unwrap(response);
  },

  getCompanyJob: async (companyId, jobId) => {
    const response = await api.get(`/recruiter/companies/${companyId}/jobs/${jobId}`);
    return unwrap(response);
  },

  createJob: async (companyId, jobData) => {
    if (!companyId || companyId === 'undefined') {
      throw new Error('Chưa chọn công ty để đăng tin.');
    }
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

  // Gợi ý ứng viên phù hợp cho 1 bài đăng hoặc toàn công ty (Recruiter AI Matching)
  getRecommendedCandidates: async (companyId, jobId, params = {}) => {
    const url = (!jobId || jobId === 'all')
      ? `/recruiter/companies/${companyId}/recommended-candidates`
      : `/recruiter/companies/${companyId}/jobs/${jobId}/recommended-candidates`;
    const response = await api.get(url, { params });
    return unwrap(response);
  },
};

export default jobService;