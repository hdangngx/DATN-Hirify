import api from "./api";

const publicCompanyService = {
  getCompanies: async (keyword = "") => {
    const response = await api.get("/companies", {
      params: { keyword },
    });
    return response.data?.data || [];
  },

  getCompanyById: async (id) => {
    const response = await api.get(`/companies/${id}`);
    return response.data?.data;
  },

  getCompanyJobs: async (companyId, page = 0, size = 10) => {
    const response = await api.get(`/companies/${companyId}/jobs`, {
      params: { page, size },
    });
    return response.data?.data;
  },
};

export default publicCompanyService;