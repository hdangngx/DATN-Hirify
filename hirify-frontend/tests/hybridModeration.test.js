import test from 'node:test'
import assert from 'node:assert/strict'
import {
  compareModerationJobs,
  fetchModerationJobsPage,
  formatDateTime,
  getAiContentSummary,
  getAiResultMeta,
  getAnalysisStateMeta,
  getPriorityMeta,
  getRuleCheckDisplay,
  getScannerMeta,
  getSecurityScannerAlert,
  getSummaryResultCounts,
  isAutomationActive,
  isContentHashChanged,
  sanitizeErrorMessage,
  shouldPollHybridView,
} from '../src/utils/hybridModeration.js'

test('maps 2-level AI results accurately and never defaults incomplete states to SAFE', () => {

  const notAnalyzedPriority = getPriorityMeta('HIGH', 'NOT_ANALYZED')
  assert.equal(notAnalyzedPriority.code, 'UNSET')
  assert.equal(notAnalyzedPriority.shortLabel, 'Chưa phân tích')

  const unavailablePriority = getPriorityMeta('STANDARD', 'UNAVAILABLE')
  assert.equal(unavailablePriority.code, 'UNSET')

  const missingCompletedPriority = getPriorityMeta(null, 'COMPLETED')
  assert.equal(missingCompletedPriority.code, 'UNSET')
  assert.doesNotMatch(missingCompletedPriority.label, /an toàn|safe/i)

  const standardPriority = getPriorityMeta('STANDARD', 'COMPLETED')
  assert.equal(standardPriority.code, 'SAFE')
  assert.equal(standardPriority.rawCode, 'STANDARD')
  assert.equal(standardPriority.label, 'An toàn')
  assert.equal(standardPriority.tone, 'positive')
  assert.match(standardPriority.description, /chưa phát hiện dấu hiệu rủi ro/i)
  assert.match(standardPriority.description, /không phải kết luận chắc chắn/i)

  const highPriority = getPriorityMeta('HIGH', 'COMPLETED')
  assert.equal(highPriority.code, 'NEEDS_REVIEW')
  assert.equal(highPriority.rawCode, 'HIGH')
  assert.equal(highPriority.label, 'Cần xem xét')
  assert.equal(highPriority.tone, 'warning')
  assert.doesNotMatch(highPriority.label, /lừa đảo|scam/i)

  const elevatedPriority = getPriorityMeta('ELEVATED', 'COMPLETED')
  assert.equal(elevatedPriority.code, 'NEEDS_REVIEW')
  assert.equal(elevatedPriority.rawCode, 'ELEVATED')
  assert.equal(elevatedPriority.label, 'Cần xem xét')
  assert.equal(elevatedPriority.tone, 'warning')
})

test('getAiResultMeta handles completed, queued, failed, stale, disabled, and unanalyzed rows', () => {
  const safe = getAiResultMeta({ analysisStatus: 'COMPLETED', reviewPriority: 'STANDARD' })
  assert.deepEqual(safe, {
    code: 'SAFE',
    group: 'SAFE',
    rawPriority: 'STANDARD',
    label: 'An toàn',
    tone: 'positive',
    active: false,
  })

  for (const p of ['HIGH', 'ELEVATED']) {
    const review = getAiResultMeta({ analysisStatus: 'COMPLETED', reviewPriority: p })
    assert.equal(review.code, 'NEEDS_REVIEW')
    assert.equal(review.rawPriority, p)
    assert.equal(review.label, 'Cần xem xét')
    assert.equal(review.tone, 'warning')
  }

  const nonSafeInputs = [
    null,
    undefined,
    { analysisStatus: 'NOT_ANALYZED' },
    { analysisStatus: 'COMPLETED', reviewPriority: null },
    { analysisStatus: 'COMPLETED', reviewPriority: 'UNKNOWN' },
    { analysisStatus: 'DISABLED' },
    { analysisStatus: 'NOT_ANALYZED', automation: { state: 'PENDING' } },
    { analysisStatus: 'NOT_ANALYZED', automation: { state: 'PROCESSING' } },
    { analysisStatus: 'UNAVAILABLE', automation: { state: 'RETRY_PENDING' } },
    { analysisStatus: 'UNAVAILABLE', automation: { state: 'FAILED' } },
    { analysisStatus: 'UNAVAILABLE' },
    { analysisStatus: 'NOT_ANALYZED', automation: { state: 'STALE' } },
  ]

  for (const input of nonSafeInputs) {
    const meta = getAiResultMeta(input)
    assert.notEqual(meta.code, 'SAFE')
    assert.notEqual(meta.group, 'SAFE')
    assert.doesNotMatch(meta.label, /an toàn|safe/i)
  }

  assert.equal(getAiResultMeta({ analysisStatus: 'UNAVAILABLE' }).code, 'FAILED')
  assert.equal(getAiResultMeta({ automation: { state: 'PROCESSING' } }).code, 'PROCESSING')
  assert.equal(getAiResultMeta({ automation: { state: 'STALE' } }).code, 'STALE')
  assert.equal(getAiResultMeta({ analysisStatus: 'DISABLED' }).code, 'DISABLED')
})

test('getSummaryResultCounts aggregates HIGH + ELEVATED into needsReviewCount', () => {
  assert.deepEqual(getSummaryResultCounts(null), { needsReviewCount: null, safeCount: null })
  assert.deepEqual(
    getSummaryResultCounts({
      highPriorityCount: 3,
      elevatedPriorityCount: 5,
      standardPriorityCount: 12,
    }),
    { needsReviewCount: 8, safeCount: 12 }
  )
})

test('fetchModerationJobsPage merges HIGH + ELEVATED for NEEDS_REVIEW with multi-page, dedupe, and sort', async () => {
  const highPage0 = Array.from({ length: 50 }, (_, idx) => ({
    id: 1000 - idx,
    createdAt: `2026-12-01T10:${String(idx % 60).padStart(2, '0')}:00`,
    hybrid: {
      analysisStatus: 'COMPLETED',
      reviewPriority: 'HIGH',
      mlScore: 0.9 - idx * 0.005,
      analyzedAt: '2026-12-02T01:00:00',
    },
  }))
  const highPage1 = [
    {
      id: 900,
      createdAt: '2026-12-01T09:00:00',
      hybrid: {
        analysisStatus: 'COMPLETED',
        reviewPriority: 'HIGH',
        mlScore: 0.55,
        analyzedAt: '2026-12-02T01:00:00',
      },
    },
  ]
  const elevatedPage0 = [
    // Duplicate id to verify deduplication
    highPage0[0],
    {
      id: 2001,
      createdAt: '2026-12-03T08:00:00',
      hybrid: {
        analysisStatus: 'COMPLETED',
        reviewPriority: 'ELEVATED',
        mlScore: 0.25,
        analyzedAt: '2026-12-03T09:00:00',
      },
    },
  ]

  const recordedCalls = []
  const fakeFetch = async (params) => {
    recordedCalls.push(params)
    if (params.priority === 'HIGH') {
      return params.page === 0
        ? { content: highPage0, totalElements: 51, totalPages: 2 }
        : { content: highPage1, totalElements: 51, totalPages: 2 }
    }
    if (params.priority === 'ELEVATED') {
      return { content: elevatedPage0, totalElements: 2, totalPages: 1 }
    }
    return { content: [{ id: 3001 }], totalElements: 1, totalPages: 1 }
  }

  const descPage = await fetchModerationJobsPage(fakeFetch, {
    status: 'PENDING_APPROVAL',
    aiResult: 'NEEDS_REVIEW',
    analysisState: 'COMPLETED',
    sortBy: 'priority',
    sortDir: 'desc',
    page: 5,
    size: 10,
  })
  assert.equal(descPage.totalElements, 52)
  assert.equal(descPage.totalPages, 6)
  assert.equal(descPage.page, 5)
  assert.equal(descPage.content.length, 2)
  assert.equal(descPage.content[1].id, 2001)

  const ascPage = await fetchModerationJobsPage(fakeFetch, {
    status: 'PENDING_APPROVAL',
    aiResult: 'NEEDS_REVIEW',
    analysisState: 'COMPLETED',
    sortBy: 'priority',
    sortDir: 'asc',
    page: 0,
    size: 10,
  })
  assert.equal(ascPage.content[0].id, 2001)

  const callsBeforeEmpty = recordedCalls.length
  const impossibleCombo = await fetchModerationJobsPage(fakeFetch, {
    aiResult: 'NEEDS_REVIEW',
    analysisState: 'FAILED',
    page: 0,
    size: 10,
  })
  assert.equal(impossibleCombo.totalElements, 0)
  assert.equal(recordedCalls.length, callsBeforeEmpty)

  await fetchModerationJobsPage(fakeFetch, { aiResult: 'SAFE', page: 0, size: 10 })
  assert.equal(recordedCalls.at(-1).priority, 'STANDARD')

  await fetchModerationJobsPage(fakeFetch, { aiResult: 'NONE', page: 0, size: 10 })
  assert.equal(recordedCalls.at(-1).priority, 'NONE')

  await fetchModerationJobsPage(fakeFetch, { aiResult: 'ALL', page: 0, size: 10 })
  assert.equal(recordedCalls.at(-1).priority, 'ALL')
})

test('compareModerationJobs orders priority, analyzedAt, and createdAt consistently', () => {
  const high = { id: 1, createdAt: '2026-12-01T10:00:00', hybrid: { analysisStatus: 'COMPLETED', reviewPriority: 'HIGH', mlScore: 0.7, analyzedAt: '2026-12-01T11:00:00' } }
  const elevated = { id: 2, createdAt: '2026-12-02T10:00:00', hybrid: { analysisStatus: 'COMPLETED', reviewPriority: 'ELEVATED', mlScore: 0.2, analyzedAt: '2026-12-02T11:00:00' } }
  const standard = { id: 3, createdAt: '2026-12-03T10:00:00', hybrid: { analysisStatus: 'COMPLETED', reviewPriority: 'STANDARD', mlScore: 0.01, analyzedAt: '2026-12-03T11:00:00' } }
  const unanalyzed = { id: 4, createdAt: '2026-12-04T10:00:00', hybrid: { analysisStatus: 'NOT_ANALYZED' } }

  const byPriorityDesc = [unanalyzed, standard, elevated, high].sort((a, b) =>
    compareModerationJobs(a, b, 'priority', 'desc')
  )
  assert.deepEqual(byPriorityDesc.map((j) => j.id), [1, 2, 3, 4])

  const byAnalyzedDesc = [unanalyzed, high, standard, elevated].sort((a, b) =>
    compareModerationJobs(a, b, 'analyzedAt', 'desc')
  )
  assert.deepEqual(byAnalyzedDesc.map((j) => j.id), [3, 2, 1, 4])
})

test('separates automation queue states and polling conditions accurately', () => {
  assert.equal(isAutomationActive({ state: 'PENDING' }), true)
  assert.equal(isAutomationActive({ state: 'PROCESSING' }), true)
  assert.equal(isAutomationActive({ state: 'RETRY_PENDING' }), true)
  assert.equal(isAutomationActive({ state: 'COMPLETED' }), false)
  assert.equal(isAutomationActive({ state: 'FAILED' }), false)
  assert.equal(isAutomationActive({ state: 'STALE' }), false)

  assert.equal(shouldPollHybridView({ automation: { state: 'PROCESSING' } }, 'PENDING_APPROVAL'), true)
  assert.equal(shouldPollHybridView({ automation: { state: 'PROCESSING' } }, 'PUBLISHED'), false)
  assert.equal(shouldPollHybridView({ automation: { state: 'COMPLETED' } }, 'PENDING_APPROVAL'), false)
  assert.equal(shouldPollHybridView({ automation: { state: 'FAILED' } }, 'PENDING_APPROVAL'), false)

  assert.equal(getAnalysisStateMeta({ analysisStatus: 'DISABLED' }).key, 'DISABLED')
  assert.equal(
    getAnalysisStateMeta({ analysisStatus: 'UNAVAILABLE', automation: { state: 'RETRY_PENDING' } }).key,
    'RETRY_PENDING'
  )
  assert.equal(
    getAnalysisStateMeta({ analysisStatus: 'UNAVAILABLE', automation: { state: 'FAILED' } }).key,
    'FAILED'
  )
})

test('detects content hash changes and sanitizes unexpected stack traces', () => {
  assert.equal(
    isContentHashChanged({ hybrid: { contentHash: 'abc' } }, { contentHash: 'def' }),
    true
  )
  assert.equal(
    isContentHashChanged({ hybrid: { contentHash: 'abc' } }, { contentHash: 'abc' }),
    false
  )

  const sanitized = sanitizeErrorMessage('java.lang.IllegalStateException: at com.example.Service(Service.java:10)')
  assert.doesNotMatch(sanitized, /IllegalStateException|com\.example/)
  assert.match(sanitized, /thủ công/i)

  assert.equal(getScannerMeta('SUSPICIOUS').tone, 'warning')
  assert.notEqual(formatDateTime('2026-11-28T01:00:00', { assumeUtc: true }), '—')
})

test('user-facing moderation labels do not expose internal version names', () => {
  const internalNamePattern = /hybrid\s*(v\d+|ml)/i
  for (const state of [
    { analysisStatus: 'DISABLED' },
    { analysisStatus: 'NOT_ANALYZED' },
    { analysisStatus: 'UNAVAILABLE' },
    { analysisStatus: 'COMPLETED', reviewPriority: 'STANDARD' },
    { analysisStatus: 'COMPLETED', reviewPriority: 'HIGH' },
  ]) {
    const aiMeta = getAiResultMeta(state)
    const analysisMeta = getAnalysisStateMeta(state)
    assert.doesNotMatch(aiMeta.label, internalNamePattern)
    assert.doesNotMatch(analysisMeta.label, internalNamePattern)
  }
  for (const prio of ['STANDARD', 'ELEVATED', 'HIGH']) {
    const p = getPriorityMeta(prio, 'COMPLETED')
    assert.doesNotMatch(p.label, internalNamePattern)
    assert.doesNotMatch(p.description, internalNamePattern)
  }
})

test('getAiContentSummary returns concise copy and keeps incomplete states non-safe', () => {
  assert.equal(
    getAiContentSummary({ analysisStatus: 'COMPLETED', priorityCode: 'SAFE' }),
    'Chưa phát hiện tín hiệu rủi ro đáng chú ý trong nội dung tin tuyển dụng.'
  )
  assert.equal(
    getAiContentSummary({ analysisStatus: 'COMPLETED', priorityCode: 'NEEDS_REVIEW' }),
    'Hệ thống phát hiện tín hiệu rủi ro hoặc dấu hiệu bất thường trong nội dung tin tuyển dụng.'
  )

  for (const incomplete of [
    { automationState: 'PENDING' },
    { automationState: 'PROCESSING' },
    { automationState: 'RETRY_PENDING' },
    { automationState: 'FAILED', analysisStatus: 'UNAVAILABLE' },
    { automationState: 'STALE' },
    { analysisStatus: 'DISABLED' },
    { analysisStatus: 'NOT_ANALYZED' },
  ]) {
    const msg = getAiContentSummary(incomplete)
    assert.doesNotMatch(msg, /chưa phát hiện tín hiệu rủi ro đáng chú ý/i)
  }
})

test('getRuleCheckDisplay handles all ML/rule combinations and incomplete states accurately', () => {
  // 1. ML below threshold, no rules (SAFE)
  const safeNoRules = getRuleCheckDisplay({
    analysisStatus: 'COMPLETED',
    assessment: { mlScore: 0.04, ruleHits: [] },
    priorityCode: 'SAFE',
  })
  assert.equal(safeNoRules.ready, true)
  assert.equal(safeNoRules.ruleHits.length, 0)
  assert.equal(safeNoRules.emptyMessage, 'Không có quy tắc R01–R06 nào được kích hoạt.')
  assert.equal(safeNoRules.mlOnlyNote, '')

  // 2. ML above threshold, no rules (NEEDS_REVIEW)
  const mlOnlyReview = getRuleCheckDisplay({
    analysisStatus: 'COMPLETED',
    assessment: { mlScore: 0.84, ruleHits: [] },
    priorityCode: 'NEEDS_REVIEW',
  })
  assert.equal(mlOnlyReview.ready, true)
  assert.equal(mlOnlyReview.ruleHits.length, 0)
  assert.equal(mlOnlyReview.emptyMessage, 'Không có quy tắc R01–R06 nào được kích hoạt.')
  assert.match(mlOnlyReview.mlOnlyNote, /mô hình học máy vẫn phát hiện tín hiệu rủi ro/i)

  // 3. ML below threshold, rule hit triggers review
  const ruleOnlyReview = getRuleCheckDisplay({
    analysisStatus: 'COMPLETED',
    assessment: {
      mlScore: 0.08,
      ruleHits: [
        {
          ruleId: 'R05',
          severity: 'MEDIUM',
          label: 'Lời hứa việc nhẹ lương cao',
          reviewGuidance: 'Kiểm tra mô tả công việc và mức lương.',
          matchCount: 1,
        },
      ],
    },
    priorityCode: 'NEEDS_REVIEW',
  })
  assert.equal(ruleOnlyReview.ready, true)
  assert.equal(ruleOnlyReview.ruleHits.length, 1)
  assert.equal(ruleOnlyReview.ruleHits[0].ruleId, 'R05')
  assert.equal(ruleOnlyReview.ruleHits[0].countText, '')
  assert.equal(ruleOnlyReview.mlOnlyNote, '')

  // 4. ML above threshold and multiple rule hits
  const bothReview = getRuleCheckDisplay({
    analysisStatus: 'COMPLETED',
    assessment: {
      mlScore: 0.96,
      ruleHits: [
        { ruleId: 'R01', severity: 'HIGH', label: 'Yêu cầu đóng phí', reviewGuidance: 'Xác minh lý do thu phí.', matchCount: 2 },
        { ruleId: 'R02', severity: 'HIGH', label: 'Yêu cầu đặt cọc', reviewGuidance: 'Cảnh báo rủi ro cọc.', matchCount: 1 },
      ],
    },
    priorityCode: 'NEEDS_REVIEW',
  })
  assert.equal(bothReview.ready, true)
  assert.equal(bothReview.ruleHits.length, 2)
  assert.equal(bothReview.ruleHits[0].countText, '2 lần')
  assert.equal(bothReview.ruleHits[0].severityLabel, 'Mức cao')

  // 5. Incomplete states
  for (const state of [
    { analysisStatus: 'NOT_ANALYZED', assessment: null, priorityCode: 'UNSET' },
    { analysisStatus: 'NOT_ANALYZED', assessment: { ruleHits: [] }, priorityCode: 'UNSET' },
    { analysisStatus: 'UNAVAILABLE', assessment: null, priorityCode: 'UNSET' },
  ]) {
    const res = getRuleCheckDisplay(state)
    assert.equal(res.ready, false)
    assert.equal(res.ruleHits.length, 0)
    assert.equal(res.emptyMessage, 'Chưa có kết quả kiểm tra theo quy tắc.')
  }
})

test('getSecurityScannerAlert separates scanner warnings cleanly from R01-R06', () => {
  const malicious = getSecurityScannerAlert({
    scannerRiskLevel: 'MALICIOUS',
    scannerWarning: 'Phát hiện dấu hiệu prompt injection trong mô tả.',
  })
  assert.deepEqual(malicious, {
    tone: 'danger',
    severityLabel: 'Rủi ro kỹ thuật cao',
    warning: 'Phát hiện dấu hiệu prompt injection trong mô tả.',
  })

  const suspicious = getSecurityScannerAlert({
    scannerRiskLevel: 'SUSPICIOUS',
    scannerWarning: 'Chứa liên kết ngoài cần kiểm tra.',
  })
  assert.equal(suspicious.tone, 'warning')
  assert.equal(suspicious.severityLabel, 'Cảnh báo nội dung')

  assert.equal(getSecurityScannerAlert({ scannerRiskLevel: 'SAFE', scannerWarning: 'OK' }), null)
  assert.equal(getSecurityScannerAlert({ scannerRiskLevel: 'MALICIOUS', scannerWarning: '' }), null)
  assert.equal(getSecurityScannerAlert(null), null)
})
