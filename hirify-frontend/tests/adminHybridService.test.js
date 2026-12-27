import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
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
})

test('company verification UI, helpers, and API wrappers are removed from job moderation drawer', () => {
  assert.equal(adminApi.getJobCompanyVerification, undefined)
  assert.equal(adminApi.refreshJobCompanyVerification, undefined)

  const drawerSource = readFileSync(
    new URL('../src/pages/admin/JobModerationDrawer.jsx', import.meta.url),
    'utf8'
  )

  for (const forbidden of [
    'CompanyVerificationSection',
    'companyVerification',
    'Xác minh doanh nghiệp',
    'Kiểm tra lại',
    'R07',
    'R08',
  ]) {
    assert.ok(
      !drawerSource.includes(forbidden),
      `Expected JobModerationDrawer.jsx not to contain "${forbidden}"`
    )
  }

  for (const required of [
    'Phân tích bằng AI',
    'Kiểm tra theo quy tắc',
    'Bộ quy tắc nội dung (R01–R06)',
    'Bộ quét bảo mật nội dung',
  ]) {
    assert.ok(
      drawerSource.includes(required),
      `Expected JobModerationDrawer.jsx to still contain "${required}"`
    )
  }
})
