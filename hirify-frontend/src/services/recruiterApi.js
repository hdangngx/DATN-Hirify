// src/services/recruiterApi.js
import api from "./api"; // 👈 Đổi từ axiosClient thành api

const recruiterApi = {
  // Lấy danh sách bài đăng tuyển dụng của Nhà tuyển dụng
  getJobs: (companyId, params) => {
    return api.get(`/recruiter/companies/${companyId}/jobs`, { params });
  },
  
  createJob: (companyId, data) => {
    return api.post(`/recruiter/companies/${companyId}/jobs`, data);
  },

  updateJob: (companyId, jobId, data) => {
    return api.put(`/recruiter/companies/${companyId}/jobs/${jobId}`, data);
  },

  closeJob: (companyId, jobId) => {
    return api.patch(`/recruiter/companies/${companyId}/jobs/${jobId}/close`);
  },

  publishJob: (companyId, jobId) => {
    return api.patch(`/recruiter/companies/${companyId}/jobs/${jobId}/publish`);
  },

  deleteJob: (companyId, jobId) => {
    return api.delete(`/recruiter/companies/${companyId}/jobs/${jobId}`);
  }
};

export default recruiterApi;