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

  getCurrentCompanyId() {
    const value = localStorage.getItem(CURRENT_COMPANY_KEY)
    return value ? Number(value) : null
  },

  setCurrentCompanyId(companyId) {
    localStorage.setItem(
      CURRENT_COMPANY_KEY,
      String(companyId),
    )
  },

  clearCurrentCompany() {
    localStorage.removeItem(CURRENT_COMPANY_KEY)
  },
}

export default companyService