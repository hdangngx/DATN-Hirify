import api from './api'

const unwrap = (response) => response.data.data

const publicJobService = {
  async getJobs({
    keyword = '',
    location = '',
    minSalary = '',
    maxSalary = '',
    page = 0,
    size = 10,
    sortBy = 'createdAt',
    sortDir = 'desc',
  } = {}) {
    const params = {
      page,
      size,
      sortBy,
      sortDir,
    }

    if (keyword.trim()) params.keyword = keyword.trim()
    if (location.trim()) params.location = location.trim()
    if (minSalary) params.minSalary = minSalary
    if (maxSalary) params.maxSalary = maxSalary

    return unwrap(
      await api.get('/jobs', { params }),
    )
  },

  async getJobById(jobId) {
    return unwrap(
      await api.get(`/jobs/${jobId}`),
    )
  },
}

export default publicJobService