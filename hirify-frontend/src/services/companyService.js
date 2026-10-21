import api from './api'

const COMPANY_STORAGE_PREFIX = 'hirify_current_company_'

export const companyService = {
  // 1. Quản lý ID công ty đang chọn trong LocalStorage
  getCurrentCompanyId: (userId) => {
    if (!userId) return null
    const val = localStorage.getItem(`${COMPANY_STORAGE_PREFIX}${userId}`)
    return val ? Number(val) : null
  },

  setCurrentCompanyId: (companyId, userId) => {
    if (!userId || companyId === undefined || companyId === null) return
    localStorage.setItem(`${COMPANY_STORAGE_PREFIX}${userId}`, String(companyId))
  },

  clearCurrentCompany: (userId) => {
    if (!userId) return
    localStorage.removeItem(`${COMPANY_STORAGE_PREFIX}${userId}`)
  },

  // 2. Các Lời gọi REST API với Backend
  getMyCompanies: async () => {
    const response = await api.get('/recruiter/companies')
    return response.data?.data || response.data || []
  },

  createCompany: async (data) => {
    const response = await api.post('/recruiter/companies', data)
    return response.data?.data || response.data
  },

  updateCompany: async (companyId, data) => {
    const response = await api.put(`/recruiter/companies/${companyId}`, data)
    return response.data?.data || response.data
  },

  getMembers: async (companyId) => {
    if (!companyId) return []
    const response = await api.get(`/recruiter/companies/${companyId}/members`)
    return response.data?.data || response.data || []
  },

  removeMember: async (companyId, membershipId) => {
    const response = await api.delete(`/recruiter/companies/${companyId}/members/${membershipId}`)
    return response.data?.data || response.data
  },

  searchCompanies: async (keyword = '') => {
    const response = await api.get('/recruiter/companies/search', { params: { keyword } })
    return response.data?.data || response.data || []
  },

  requestToJoinCompany: async (companyId) => {
    const response = await api.post(`/recruiter/companies/${companyId}/join`)
    return response.data?.data || response.data
  },

  // Bổ sung alias requestToJoin để tương thích với lời gọi hàm trong giao diện Company.jsx
  requestToJoin: async (companyId) => {
    const response = await api.post(`/recruiter/companies/${companyId}/join`)
    return response.data?.data || response.data
  },

  getJoinRequests: async (companyId) => {
    if (!companyId) return []
    const response = await api.get(`/recruiter/companies/${companyId}/join-requests`)
    return response.data?.data || response.data || []
  },

  approveJoinRequest: async (companyId, membershipId) => {
    const response = await api.patch(`/recruiter/companies/${companyId}/join-requests/${membershipId}/approve`)
    return response.data?.data || response.data
  },

  rejectJoinRequest: async (companyId, membershipId) => {
    const response = await api.patch(`/recruiter/companies/${companyId}/join-requests/${membershipId}/reject`)
    return response.data?.data || response.data
  },
}

export default companyService