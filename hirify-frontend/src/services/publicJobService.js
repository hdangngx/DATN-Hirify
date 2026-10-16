import api from './api'

const unwrap = (response) => response.data.data

const publicJobService = {
  async getJobs({
    keyword = '',
    location = '',
    category = '',
    jobTypes = [],
    minSalary = '',
    maxSalary = '',
    page = 0,
    size = 10,
    sortBy = 'createdAt',
    sortDir = 'desc',
  } = {}) {
    const params = new URLSearchParams()

    params.set('page', String(page))
    params.set('size', String(size))
    params.set('sortBy', sortBy)
    params.set('sortDir', sortDir)

    if (keyword.trim()) {
      params.set('keyword', keyword.trim())
    }

    if (location.trim()) {
      params.set('location', location.trim())
    }

    if (category) {
      params.set('category', category)
    }

    jobTypes.forEach((type) => {
      params.append('jobTypes', type)
    })

    if (minSalary !== '' && minSalary != null) {
      params.set('minSalary', String(minSalary))
    }

    if (maxSalary !== '' && maxSalary != null) {
      params.set('maxSalary', String(maxSalary))
    }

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