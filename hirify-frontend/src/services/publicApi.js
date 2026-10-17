// src/services/publicApi.js
import api from "./api";

const publicApi = {
  // Lấy danh sách việc làm công khai
  getJobs: (params) => {
    return api.get("/jobs", { params });
  },

  // Lấy chi tiết việc làm theo ID
  getJobById: (id) => {
    return api.get(`/jobs/${id}`);
  },

  // Lấy danh sách công ty công khai
  getCompanies: (params) => {
    return api.get("/companies", { params });
  },

  // Lấy chi tiết công ty
  getCompanyById: (id) => {
    return api.get(`/companies/${id}`);
  },

  // Lấy danh sách việc làm của công ty
  getCompanyJobs: (companyId, params) => {
    return api.get(`/companies/${companyId}/jobs`, { params });
  },

  // Lấy thống kê trang chủ
  getHomeStats: () => {
    return api.get("/home/stats");
  },
};

export default publicApi;