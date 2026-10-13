import api from './api'

const unwrap = (response) => response.data.data

const publicService = {
  async getJobs(params = {}) {
    return unwrap(
      await api.get('/jobs', { params }),
    )
  },

  async getCompanies(keyword = '') {
    return unwrap(
      await api.get('/companies', {
        params: { keyword },
      }),
    )
  },
}

export default publicService