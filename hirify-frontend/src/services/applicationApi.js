import api from './api'

const unwrap = (response) => response.data.data

const applicationApi = {
  async applyJob({ jobId, resumeId, coverLetter }) {
    const response = await api.post('/applications/apply', {
      jobId,
      resumeId,
      coverLetter: coverLetter?.trim() || null,
    })

    return unwrap(response)
  },

  async getMyApplications(page = 0, size = 20) {
    return unwrap(
      await api.get('/applications/my-applications', {
        params: { page, size },
      }),
    )
  },
}

export default applicationApi
