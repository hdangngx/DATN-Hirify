import test from 'node:test'
import assert from 'node:assert/strict'
import {
  formatDateTime,
  formatMlScore100,
  formatMlScoreLabel,
  getAnalysisStateMeta,
  getPriorityMeta,
  getScannerMeta,
  isAutomationActive,
  isContentHashChanged,
  sanitizeErrorMessage,
  shouldPollHybridView,
} from '../src/utils/hybridModeration.js'

test('never displays score 0 or SAFE when analysis is not completed', () => {
  assert.equal(formatMlScore100(null), null)
  assert.equal(formatMlScoreLabel(undefined), '—')

  const notAnalyzedPriority = getPriorityMeta('HIGH', 'NOT_ANALYZED')
  assert.equal(notAnalyzedPriority.code, 'UNSET')
  assert.equal(notAnalyzedPriority.shortLabel, 'Chưa đánh giá')

  const unavailablePriority = getPriorityMeta('STANDARD', 'UNAVAILABLE')
  assert.equal(unavailablePriority.code, 'UNSET')

  const standardPriority = getPriorityMeta('STANDARD', 'COMPLETED')
  assert.equal(standardPriority.label, 'Kiểm duyệt thông thường')
  assert.doesNotMatch(standardPriority.label, /an toàn|safe/i)

  const highPriority = getPriorityMeta('HIGH', 'COMPLETED')
  assert.equal(highPriority.label, 'Ưu tiên kiểm duyệt cao')
  assert.doesNotMatch(highPriority.label, /lừa đảo|scam/i)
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
