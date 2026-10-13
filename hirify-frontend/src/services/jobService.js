import api from './api'

const unwrap = (response) => response.data.data

const jobService = {
  async getCompanyJobs(companyId, page = 0, size = 50) {
    return unwrap(
      await api.get(`/recruiter/companies/${companyId}/jobs`, {
        params: { page, size },
      }),
    )
  },

  async getJobById(jobId) {
    return unwrap(await api.get(`/jobs/${jobId}`))
  },

  async createJob(companyId, data) {
    return unwrap(
      await api.post(
        `/recruiter/companies/${companyId}/jobs`,
        data,
      ),
    )
  },

  async updateJob(companyId, jobId, data) {
    return unwrap(
      await api.put(
        `/recruiter/companies/${companyId}/jobs/${jobId}`,
        data,
      ),
    )
  },

  async closeJob(companyId, jobId) {
    return unwrap(
      await api.patch(
        `/recruiter/companies/${companyId}/jobs/${jobId}/close`,
      ),
    )
  },

  async publishJob(companyId, jobId) {
    return unwrap(
      await api.patch(
        `/recruiter/companies/${companyId}/jobs/${jobId}/publish`,
      ),
    )
  },
}

export default jobService