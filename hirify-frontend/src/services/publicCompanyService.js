import api from "./api";

const publicCompanyService = {
  getCompanies: async (keywordOrParams = "", page = 0, size = 12) => {
    const params =
      typeof keywordOrParams === "object" && keywordOrParams !== null
        ? {
            keyword: keywordOrParams.keyword || "",
            page: keywordOrParams.page ?? 0,
            size: keywordOrParams.size ?? 12,
          }
        : { keyword: keywordOrParams || "", page, size };
    const response = await api.get("/companies", { params });
    return response.data?.data ?? [];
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