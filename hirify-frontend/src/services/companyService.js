import api from './api';

const unwrap = (res) => (res?.data?.data !== undefined ? res.data.data : res?.data);

export const companyService = {
  // ==========================================
  // 1. KÊNH NHÀ TUYỂN DỤNG (RECRUITER COMPANIES)
  // ==========================================
  getMyCompanies: async () => {
    const response = await api.get('/recruiter/companies');
    return unwrap(response) || [];
  },

  createCompany: async (companyData) => {
    const response = await api.post('/recruiter/companies', companyData);
    return unwrap(response);
  },

  updateCompany: async (companyId, companyData) => {
    const response = await api.put(`/recruiter/companies/${companyId}`, companyData);
    return unwrap(response);
  },

  deleteCompany: async (companyId) => {
    const response = await api.delete(`/recruiter/companies/${companyId}`);
    return unwrap(response);
  },

  leaveCompany: async (companyId) => {
    const response = await api.delete(`/recruiter/companies/${companyId}/leave`);
    return unwrap(response);
  },

  searchCompanies: async (keyword = '') => {
    const response = await api.get('/recruiter/companies/search', {
      params: { keyword: keyword ? keyword.trim() : '' },
    });
    return unwrap(response) || [];
  },

  requestToJoinCompany: async (companyId) => {
    const response = await api.post(`/recruiter/companies/${companyId}/join`);
    return unwrap(response);
  },

  getMembers: async (companyId) => {
    const response = await api.get(`/recruiter/companies/${companyId}/members`);
    return unwrap(response) || [];
  },

  removeMember: async (companyId, membershipId) => {
    const response = await api.delete(`/recruiter/companies/${companyId}/members/${membershipId}`);
    return unwrap(response);
  },

  getJoinRequests: async (companyId) => {
    const response = await api.get(`/recruiter/companies/${companyId}/join-requests`);
    return unwrap(response) || [];
  },

  approveJoinRequest: async (companyId, membershipId) => {
    const response = await api.patch(
      `/recruiter/companies/${companyId}/join-requests/${membershipId}/approve`
    );
    return unwrap(response);
  },

  rejectJoinRequest: async (companyId, membershipId) => {
    const response = await api.patch(
      `/recruiter/companies/${companyId}/join-requests/${membershipId}/reject`
    );
    return unwrap(response);
  },

  // ==========================================
  // 3. TIỆN ÍCH LƯU TRỮ CÔNG TY HIỆN TẠI (LOCALSTORAGE)
  // ==========================================
  getCurrentCompanyId: (userId) => {
    if (!userId) return null;
    const key = `hirify_current_company_${userId}`;
    const saved = localStorage.getItem(key);
    return saved ? Number(saved) : null;
  },

  setCurrentCompanyId: (companyId, userId) => {
    if (!userId || !companyId) return;
    const key = `hirify_current_company_${userId}`;
    localStorage.setItem(key, String(companyId));
  },

  clearCurrentCompany: (userId) => {
    if (!userId) return;
    const key = `hirify_current_company_${userId}`;
    localStorage.removeItem(key);
  },
};

export default companyService;