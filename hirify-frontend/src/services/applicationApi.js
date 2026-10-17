import api from './api'

const unwrap = (response) => response.data.data

const applicationApi = {
  async applyJob({ jobId, resumeId, coverLetter }) {
    return unwrap(
      await api.post('/applications/apply', {
        jobId,
        resumeId,
        coverLetter: coverLetter?.trim() || null,
      }),
    )
  },

  async getMyApplications(page = 0, size = 20) {
    return unwrap(
      await api.get('/applications/my-applications', {
        params: { page, size },
      }),
    )
  },

  async getCompanyApplications(companyId, page = 0, size = 200) {
    return unwrap(
      await api.get(`/applications/companies/${companyId}`, {
        params: { page, size },
      }),
    )
  },

  async getJobApplications(companyId, jobId, page = 0, size = 50) {
    return unwrap(
      await api.get(
        `/applications/companies/${companyId}/jobs/${jobId}`,
        { params: { page, size } },
      ),
    )
  },

  async updateStatus(companyId, applicationId, status) {
    return unwrap(
      await api.put(
        `/applications/companies/${companyId}/${applicationId}/status`,
        { status },
      ),
    )
  },
}

export default applicationApi
