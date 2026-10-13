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
}

export default applicationApi