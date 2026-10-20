import api from './api'

const CURRENT_COMPANY_KEY = 'hirify_current_company_id'

const unwrap = (response) => response.data.data

const companyService = {
  async getMyCompanies() {
    return unwrap(await api.get('/recruiter/companies'))
  },

  async createCompany(data) {
    return unwrap(await api.post('/recruiter/companies', data))
  },

  async updateCompany(companyId, data) {
    return unwrap(await api.put(`/recruiter/companies/${companyId}`, data))
  },

  async getMembers(companyId) {
    return unwrap(await api.get(`/recruiter/companies/${companyId}/members`))
  },

  async removeMember(companyId, membershipId) {
    return unwrap(await api.delete(`/recruiter/companies/${companyId}/members/${membershipId}`))
  },

  async searchCompanies(keyword) {
    return unwrap(
      await api.get('/recruiter/companies/search', {
        params: { keyword },
      }),
    )
  },

  async requestToJoin(companyId) {
    return unwrap(
      await api.post(`/recruiter/companies/${companyId}/join`),
    )
  },

  async getJoinRequests(companyId) {
    return unwrap(
      await api.get(
        `/recruiter/companies/${companyId}/join-requests`,
      ),
    )
  },

  async approveJoinRequest(companyId, membershipId) {
    return unwrap(
      await api.patch(
        `/recruiter/companies/${companyId}/join-requests/${membershipId}/approve`,
      ),
    )
  },

  async rejectJoinRequest(companyId, membershipId) {
    return unwrap(
      await api.patch(
        `/recruiter/companies/${companyId}/join-requests/${membershipId}/reject`,
      ),
    )
  },

  getCurrentCompanyId(userId) {
    const value = localStorage.getItem(`${CURRENT_COMPANY_KEY}_${userId}`)
    return value ? Number(value) : null
  },

  setCurrentCompanyId(companyId, userId) {
    localStorage.setItem(
      `${CURRENT_COMPANY_KEY}_${userId}`,
      String(companyId),
    )
  },

  clearCurrentCompany(userId) {
    localStorage.removeItem(`${CURRENT_COMPANY_KEY}_${userId}`)
  },
}

export default companyService