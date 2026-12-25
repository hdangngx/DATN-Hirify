import test from 'node:test'
import assert from 'node:assert/strict'
import api from '../src/services/api.js'
import adminApi from '../src/services/adminApi.js'
import jobService from '../src/services/jobService.js'

test('adminApi company and chat-log endpoints preserve Axios response and routes', async (t) => {
  const originalGet = api.get
  const originalPatch = api.patch
  const originalDelete = api.delete
  const calls = []

  t.after(() => {
    api.get = originalGet
    api.patch = originalPatch
    api.delete = originalDelete
  })

  api.get = async (url, config) => {
    calls.push({ method: 'GET', url, config })
    return { data: { success: true, data: { content: [], totalElements: 0 } } }
  }
  api.patch = async (url, body, config) => {
    calls.push({ method: 'PATCH', url, body, config })
    return { data: { success: true, data: { id: 7 } } }
  }
  api.delete = async (url) => {
    calls.push({ method: 'DELETE', url })
    return { data: { success: true, data: null } }
  }

  const companiesRes = await adminApi.getCompanies({ page: 0, size: 10, status: 'PENDING' })
  assert.equal(companiesRes.data.success, true)
  assert.equal(calls[0].url, '/admin/companies')
  assert.deepEqual(calls[0].config.params, { page: 0, size: 10, status: 'PENDING' })

  await adminApi.approveCompany(7)
  assert.equal(calls[1].method, 'PATCH')
  assert.equal(calls[1].url, '/admin/companies/7/approve')

  await adminApi.rejectCompany(7, 'Thiếu giấy phép')
  assert.equal(calls[2].method, 'PATCH')
  assert.equal(calls[2].url, '/admin/companies/7/reject')
  assert.equal(calls[2].body, null)
  assert.deepEqual(calls[2].config.params, { reason: 'Thiếu giấy phép' })

  await adminApi.deleteCompany(7)
  assert.equal(calls[3].method, 'DELETE')
  assert.equal(calls[3].url, '/admin/companies/7')

  const chatRes = await adminApi.getChatLogs({ keyword: 'java', page: 1, size: 10 })
  assert.equal(chatRes.data.success, true)
  assert.equal(calls[4].url, '/admin/chat-logs')
  assert.deepEqual(calls[4].config.params, { keyword: 'java', page: 1, size: 10 })
})

test('jobService.getRecommendedCandidates handles company-wide and job-specific routes', async (t) => {
  const originalGet = api.get
  const calls = []

  t.after(() => {
    api.get = originalGet
  })

  api.get = async (url, config) => {
    calls.push({ url, config })
    return { data: { success: true, data: { content: [{ matchScore: 90 }], totalElements: 1 } } }
  }

  const allRes = await jobService.getRecommendedCandidates(3, '', { page: 0, size: 10 })
  assert.equal(allRes.totalElements, 1)
  assert.equal(calls[0].url, '/recruiter/companies/3/recommended-candidates')
  assert.deepEqual(calls[0].config.params, { page: 0, size: 10 })

  const allKeywordRes = await jobService.getRecommendedCandidates(3, 'all', { page: 1, size: 10, minScore: 70 })
  assert.equal(allKeywordRes.content[0].matchScore, 90)
  assert.equal(calls[1].url, '/recruiter/companies/3/recommended-candidates')
  assert.deepEqual(calls[1].config.params, { page: 1, size: 10, minScore: 70 })

  const jobRes = await jobService.getRecommendedCandidates(3, 42, { page: 0, size: 10, keyword: 'react' })
  assert.equal(jobRes.totalElements, 1)
  assert.equal(calls[2].url, '/recruiter/companies/3/jobs/42/recommended-candidates')
  assert.deepEqual(calls[2].config.params, { page: 0, size: 10, keyword: 'react' })
})
