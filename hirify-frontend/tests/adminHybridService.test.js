import test from 'node:test'
import assert from 'node:assert/strict'
import api from '../src/services/api.js'
import adminApi from '../src/services/adminApi.js'

test('adminApi hybrid endpoints call expected routes and unwrap ApiResponse payload', async (t) => {
  const originalGet = api.get
  const originalPost = api.post
  const calls = []

  t.after(() => {
    api.get = originalGet
    api.post = originalPost
  })

  api.get = async (url, config) => {
    calls.push({ method: 'GET', url, config })
    return {
      data: {
        success: true,
        data: url.endsWith('/summary')
          ? { pendingApprovalCount: 4, highPriorityCount: 1 }
          : url === '/admin/moderation/jobs/hybrid'
          ? { content: [{ id: 12 }], page: { totalElements: 1, totalPages: 1 } }
          : { jobId: 12, analysisStatus: 'COMPLETED' },
      },
    }
  }

  api.post = async (url) => {
    calls.push({ method: 'POST', url })
    return {
      data: {
        success: true,
        data: { jobId: 12, analysisStatus: 'NOT_ANALYZED', automation: { state: 'PENDING' } },
      },
    }
  }

  const controller = new AbortController()
  const list = await adminApi.getHybridModerationJobs(
    { status: 'PENDING_APPROVAL', priority: 'HIGH', page: 0, size: 10 },
    { signal: controller.signal }
  )
  assert.equal(list.content[0].id, 12)
  assert.equal(calls[0].url, '/admin/moderation/jobs/hybrid')
  assert.equal(calls[0].config.params.priority, 'HIGH')
  assert.equal(calls[0].config.signal, controller.signal)

  const summary = await adminApi.getHybridModerationSummary({ signal: controller.signal })
  assert.equal(summary.pendingApprovalCount, 4)
  assert.equal(calls[1].url, '/admin/moderation/jobs/hybrid/summary')

  const detail = await adminApi.getHybridModerationJobDetail(12)
  assert.equal(calls[2].url, '/admin/moderation/jobs/hybrid/12')
  assert.equal(detail.jobId, 12)

  const view = await adminApi.getJobHybridModeration(12)
  assert.equal(calls[3].url, '/admin/moderation/jobs/12/hybrid')
  assert.equal(view.analysisStatus, 'COMPLETED')

  const triggered = await adminApi.analyzeJobHybridModeration(12)
  assert.equal(calls[4].method, 'POST')
  assert.equal(calls[4].url, '/admin/moderation/jobs/12/hybrid')
  assert.equal(triggered.automation.state, 'PENDING')

  const verified = await adminApi.getJobCompanyVerification(12)
  assert.equal(calls[5].method, 'GET')
  assert.equal(calls[5].url, '/admin/moderation/jobs/12/company-verification')
  assert.equal(verified.jobId, 12)

  const refreshed = await adminApi.refreshJobCompanyVerification(12)
  assert.equal(calls[6].method, 'POST')
  assert.equal(calls[6].url, '/admin/moderation/jobs/12/company-verification/refresh')
  assert.equal(refreshed.jobId, 12)
})
