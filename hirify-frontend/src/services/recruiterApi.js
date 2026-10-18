import api from './api'

export const recruiterApi = {
  getMyCompanies: async () => {
    const res = await api.get('/recruiter/companies')
    return res.data?.data || res.data || []
  },
  createCompany: async (data) => {
    const res = await api.post('/recruiter/companies', data)
    return res.data?.data || res.data
  },
  getCompanyJobs: async (companyId, page = 0, size = 10) => {
    if (!companyId || companyId === 'undefined') {
      throw new Error('Vui lòng chọn hoặc tạo công ty trước khi tải danh sách công việc.')
    }
    const res = await api.get(`/recruiter/companies/${companyId}/jobs`, {
      params: { page, size }
    })
    return res.data?.data || res.data
  },
  createJob: async (companyId, jobData) => {
    if (!companyId || companyId === 'undefined') {
      throw new Error('Chưa chọn công ty để đăng tin.')
    }
    const res = await api.post(`/recruiter/companies/${companyId}/jobs`, jobData)
    return res.data?.data || res.data
  },
  updateJob: async (companyId, jobId, jobData) => {
    const res = await api.put(`/recruiter/companies/${companyId}/jobs/${jobId}`, jobData)
    return res.data?.data || res.data
  },
  closeJob: async (companyId, jobId) => {
    const res = await api.patch(`/recruiter/companies/${companyId}/jobs/${jobId}/close`)
    return res.data?.data || res.data
  },
  publishJob: async (companyId, jobId) => {
    const res = await api.patch(`/recruiter/companies/${companyId}/jobs/${jobId}/publish`)
    return res.data?.data || res.data
  },
  deleteJob: async (companyId, jobId) => {
    const res = await api.delete(`/recruiter/companies/${companyId}/jobs/${jobId}`)
    return res.data?.data || res.data
  }
}

export default recruiterApi