import api from './api'

// A shared request prevents every JobCard from making a duplicate GET request.
// The cache is bound to the access token so switching accounts never reuses another user's data.
let tokenForCache = null
let cachedIds = null
let pending = null

function syncAccount() {
  const currentToken = localStorage.getItem('hirify_access_token')
  if (currentToken !== tokenForCache) {
    tokenForCache = currentToken
    cachedIds = null
    pending = null
  }
  return currentToken
}

function broadcast() {
  window.dispatchEvent(new Event('hirify:saved-jobs-changed'))
}

const savedJobsApi = {
  async getIds({ force = false } = {}) {
    if (!syncAccount()) return []
    if (!force && cachedIds !== null) return [...cachedIds]
    if (!force && pending) return [...(await pending)]

    const requestToken = tokenForCache
    const request = api.get('/candidate/saved-jobs').then((response) => {
      const ids = response.data?.data
      const normalized = Array.isArray(ids)
        ? ids.map(Number).filter(Number.isFinite)
        : []
      if (tokenForCache === requestToken) cachedIds = normalized
      return normalized
    })
    pending = request
    try {
      return [...(await request)]
    } finally {
      if (pending === request) pending = null
    }
  },

  async save(jobId) {
    if (!syncAccount()) throw new Error('Vui lòng đăng nhập để lưu việc làm.')
    await api.post(`/candidate/saved-jobs/${jobId}`)
    // Refresh instead of reusing a possibly stale in-flight GET.
    cachedIds = null
    const ids = await this.getIds({ force: true })
    broadcast()
    return ids
  },

  async unsave(jobId) {
    if (!syncAccount()) throw new Error('Vui lòng đăng nhập để bỏ lưu việc làm.')
    await api.delete(`/candidate/saved-jobs/${jobId}`)
    cachedIds = null
    const ids = await this.getIds({ force: true })
    broadcast()
    return ids
  },
}

export default savedJobsApi
