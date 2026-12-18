import api from './api'

const unwrap = (response) =>
  response.data.data

const publicService = {
  async getJobs(params = {}) {
    return unwrap(
      await api.get('/jobs', {
        params,
      }),
    )
  },

  async getCompanies(
    keywordOrParams = '',
    page = 0,
    size = 12,
  ) {
    const params =
      typeof keywordOrParams === 'object' && keywordOrParams !== null
        ? {
            keyword: keywordOrParams.keyword || '',
            page: keywordOrParams.page ?? 0,
            size: keywordOrParams.size ?? 12,
          }
        : {
            keyword: keywordOrParams || '',
            page,
            size,
          }
    return unwrap(
      await api.get('/companies', {
        params,
      }),
    )
  },

  async getCompanyById(
    companyId,
  ) {
    return unwrap(
      await api.get(
        `/companies/${companyId}`,
      ),
    )
  },

  async getCompanyJobs(
    companyId,
    page = 0,
    size = 10,
  ) {
    return unwrap(
      await api.get(
        `/companies/${companyId}/jobs`,
        {
          params: {
            page,
            size,
          },
        },
      ),
    )
  },

  async getHomeStats({ signal } = {}) {
    return unwrap(
      await api.get(
        '/home/stats',
        { signal },
      ),
    )
  },
}

export default publicService
