import { readPage } from './dataIntegrity.js'

const ACTIVE_AUTOMATION_STATES = new Set(['PENDING', 'PROCESSING', 'RETRY_PENDING'])

const BACKEND_MAX_PAGE_SIZE = 50
const NON_COMPLETED_ANALYSIS_FILTERS = new Set(['IN_PROGRESS', 'NOT_ANALYZED', 'FAILED', 'DISABLED'])

export function isAutomationActive(automation) {
  return Boolean(automation?.state && ACTIVE_AUTOMATION_STATES.has(automation.state))
}

export function shouldPollHybridView(hybridView, jobStatus) {
  if (jobStatus !== 'PENDING_APPROVAL') return false
  return isAutomationActive(hybridView?.automation)
}

export function getPriorityMeta(reviewPriority, analysisStatus) {
  if (analysisStatus !== 'COMPLETED') {
    return {
      code: 'UNSET',
      rawCode: 'UNSET',
      label: 'Chưa có kết quả',
      shortLabel: 'Chưa phân tích',
      tone: 'neutral',
      description: 'Chưa có kết quả phân tích AI cho phiên bản nội dung hiện tại.',
    }
  }
  switch (reviewPriority) {
    case 'HIGH':
    case 'ELEVATED':
      return {
        code: 'NEEDS_REVIEW',
        rawCode: reviewPriority,
        label: 'Cần xem xét',
        shortLabel: 'Cần xem xét',
        tone: 'warning',
        description:
          'Hệ thống phát hiện tín hiệu rủi ro hoặc dấu hiệu bất thường cần Admin rà soát kỹ trước khi quyết định (không phải kết luận chắc chắn là lừa đảo).',
      }
    case 'STANDARD':
      return {
        code: 'SAFE',
        rawCode: 'STANDARD',
        label: 'An toàn',
        shortLabel: 'An toàn',
        tone: 'positive',
        description:
          'Nhãn “An toàn” chỉ có nghĩa là hệ thống chưa phát hiện dấu hiệu rủi ro từ mô hình AI và bộ quy tắc hiện hành — không phải kết luận chắc chắn tin tuyển dụng hợp lệ. Admin vẫn cần kiểm duyệt thủ công trước khi phê duyệt.',
      }
    default:
      return {
        code: 'UNSET',
        rawCode: 'UNSET',
        label: 'Chưa có kết quả',
        shortLabel: 'Chưa phân tích',
        tone: 'neutral',
        description: 'Chưa có kết quả phân loại AI hợp lệ.',
      }
  }
}

export function getAiResultMeta(hybrid) {
  const autoState = hybrid?.automation?.state || null
  const status = hybrid?.analysisStatus || null
  const priority = hybrid?.assessment?.reviewPriority ?? hybrid?.reviewPriority ?? null

  if (autoState === 'PENDING') {
    return { code: 'PENDING', group: 'IN_PROGRESS', label: 'Đang chờ phân tích', tone: 'info', active: true }
  }
  if (autoState === 'PROCESSING') {
    return { code: 'PROCESSING', group: 'IN_PROGRESS', label: 'Đang phân tích', tone: 'info', active: true }
  }
  if (autoState === 'RETRY_PENDING') {
    return { code: 'RETRY_PENDING', group: 'IN_PROGRESS', label: 'Đang thử lại', tone: 'info', active: true }
  }
  if (autoState === 'FAILED' || (!autoState && status === 'UNAVAILABLE')) {
    return { code: 'FAILED', group: 'FAILED', label: 'Phân tích thất bại', tone: 'danger', active: false }
  }
  if (status === 'COMPLETED' && (priority === 'HIGH' || priority === 'ELEVATED')) {
    return {
      code: 'NEEDS_REVIEW',
      group: 'NEEDS_REVIEW',
      rawPriority: priority,
      label: 'Cần xem xét',
      tone: 'warning',
      active: false,
    }
  }
  if (status === 'COMPLETED' && priority === 'STANDARD') {
    return {
      code: 'SAFE',
      group: 'SAFE',
      rawPriority: 'STANDARD',
      label: 'An toàn',
      tone: 'positive',
      active: false,
    }
  }
  if (autoState === 'STALE') {
    return { code: 'STALE', group: 'NOT_ANALYZED', label: 'Cần phân tích lại', tone: 'neutral', active: false }
  }
  if (status === 'DISABLED') {
    return { code: 'DISABLED', group: 'NOT_ANALYZED', label: 'AI đang tắt', tone: 'neutral', active: false }
  }
  return { code: 'NOT_ANALYZED', group: 'NOT_ANALYZED', label: 'Chưa phân tích', tone: 'neutral', active: false }
}

export function getSummaryResultCounts(summary) {
  if (!summary) {
    return { needsReviewCount: null, safeCount: null }
  }
  return {
    needsReviewCount: Number(summary.highPriorityCount || 0) + Number(summary.elevatedPriorityCount || 0),
    safeCount: summary.standardPriorityCount != null ? Number(summary.standardPriorityCount) : null,
  }
}

function normalizeUtcIso(value, assumeUtc = false) {
  if (
    assumeUtc &&
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value) &&
    !/(Z|[+-]\d{2}:\d{2})$/.test(value)
  ) {
    return `${value}Z`
  }
  return value
}

function toMillis(value, { assumeUtc = false } = {}) {
  if (!value) return null
  const ms = Date.parse(normalizeUtcIso(value, assumeUtc))
  return Number.isFinite(ms) ? ms : null
}

function compareCreatedDesc(a, b) {
  const tA = toMillis(a?.createdAt)
  const tB = toMillis(b?.createdAt)
  if (tA !== tB) {
    if (tA == null) return 1
    if (tB == null) return -1
    return tB - tA
  }
  const idA = Number(a?.id ?? 0)
  const idB = Number(b?.id ?? 0)
  return idB - idA
}

function priorityRank(job) {
  if (job?.hybrid?.analysisStatus !== 'COMPLETED') return 0
  switch (job?.hybrid?.reviewPriority) {
    case 'HIGH':
      return 3
    case 'ELEVATED':
      return 2
    case 'STANDARD':
      return 1
    default:
      return 0
  }
}

export function compareModerationJobs(a, b, sortBy = 'priority', sortDir = 'desc') {
  const asc = String(sortDir).toLowerCase() === 'asc'
  const field = String(sortBy || 'createdAt')

  if (field === 'priority') {
    const rankA = priorityRank(a)
    const rankB = priorityRank(b)
    const hasA = rankA > 0
    const hasB = rankB > 0
    if (hasA !== hasB) {
      return hasA ? -1 : 1
    }
    if (hasA) {
      if (rankA !== rankB) return asc ? rankA - rankB : rankB - rankA
      const scoreA = Number(a?.hybrid?.mlScore ?? 0)
      const scoreB = Number(b?.hybrid?.mlScore ?? 0)
      if (scoreA !== scoreB) return asc ? scoreA - scoreB : scoreB - scoreA
    }
    return compareCreatedDesc(a, b)
  }

  if (field === 'analyzedAt') {
    const tA = toMillis(a?.hybrid?.analyzedAt, { assumeUtc: true })
    const tB = toMillis(b?.hybrid?.analyzedAt, { assumeUtc: true })
    if (tA == null && tB == null) return compareCreatedDesc(a, b)
    if (tA == null) return 1
    if (tB == null) return -1
    if (tA !== tB) return asc ? tA - tB : tB - tA
    return compareCreatedDesc(a, b)
  }

  if (asc) {
    const tA = toMillis(a?.createdAt)
    const tB = toMillis(b?.createdAt)
    if (tA !== tB) {
      if (tA == null) return 1
      if (tB == null) return -1
      return tA - tB
    }
    return Number(a?.id ?? 0) - Number(b?.id ?? 0)
  }
  return compareCreatedDesc(a, b)
}

export async function fetchModerationJobsPage(
  fetchPageFn,
  {
    status = 'PENDING_APPROVAL',
    aiResult = 'ALL',
    analysisState = 'ALL',
    keyword = '',
    sortBy = 'priority',
    sortDir = 'desc',
    page = 0,
    size = 10,
  } = {},
  { signal } = {}
) {
  const safeSize = Math.max(1, Number(size) || 10)
  const safeRequestedPage = Math.max(0, Number(page) || 0)

  if (aiResult !== 'NEEDS_REVIEW') {
    const priority = aiResult === 'SAFE' ? 'STANDARD' : aiResult === 'NONE' ? 'NONE' : 'ALL'
    const params = {
      status,
      priority,
      analysisState,
      sortBy,
      sortDir,
      page: safeRequestedPage,
      size: safeSize,
    }
    if (keyword) params.keyword = keyword
    const payload = await fetchPageFn(params, { signal })
    const parsed = readPage(payload)
    return {
      ...parsed,
      page: parsed.totalPages > 0 ? Math.min(safeRequestedPage, parsed.totalPages - 1) : 0,
      size: safeSize,
    }
  }

  if (NON_COMPLETED_ANALYSIS_FILTERS.has(analysisState)) {
    return { content: [], totalElements: 0, totalPages: 0, page: 0, size: safeSize }
  }

  const fetchAllForPriority = async (priorityCode) => {
    const baseParams = {
      status,
      priority: priorityCode,
      analysisState,
      sortBy,
      sortDir,
      page: 0,
      size: BACKEND_MAX_PAGE_SIZE,
    }
    if (keyword) baseParams.keyword = keyword

    const first = readPage(await fetchPageFn(baseParams, { signal }))
    if (first.totalPages <= 1) return first.content

    const remaining = await Promise.all(
      Array.from({ length: first.totalPages - 1 }, (_, idx) =>
        fetchPageFn({ ...baseParams, page: idx + 1 }, { signal }).then(readPage)
      )
    )
    return [first, ...remaining].flatMap((p) => p.content)
  }

  const [highItems, elevatedItems] = await Promise.all([
    fetchAllForPriority('HIGH'),
    fetchAllForPriority('ELEVATED'),
  ])

  const deduped = new Map()
  for (const item of [...highItems, ...elevatedItems]) {
    if (item?.id != null && !deduped.has(item.id)) {
      deduped.set(item.id, item)
    }
  }

  const merged = Array.from(deduped.values()).sort((a, b) =>
    compareModerationJobs(a, b, sortBy, sortDir)
  )
  const totalElements = merged.length
  const totalPages = totalElements === 0 ? 0 : Math.ceil(totalElements / safeSize)
  const safePage = totalPages > 0 ? Math.min(safeRequestedPage, totalPages - 1) : 0
  const start = safePage * safeSize
  return {
    content: merged.slice(start, start + safeSize),
    totalElements,
    totalPages,
    page: safePage,
    size: safeSize,
  }
}

export function getAnalysisStateMeta(hybrid) {
  const autoState = hybrid?.automation?.state || null
  const status = hybrid?.analysisStatus || null

  if (autoState === 'PENDING') {
    return { key: 'PENDING', label: 'Đang chờ xử lý', tone: 'info', active: true }
  }
  if (autoState === 'PROCESSING') {
    return { key: 'PROCESSING', label: 'Đang phân tích', tone: 'info', active: true }
  }
  if (autoState === 'RETRY_PENDING') {
    return { key: 'RETRY_PENDING', label: 'Chờ thử lại', tone: 'warning', active: true }
  }
  if (autoState === 'FAILED' || (!autoState && status === 'UNAVAILABLE')) {
    return { key: 'FAILED', label: 'Phân tích thất bại', tone: 'danger', active: false }
  }
  if (autoState === 'STALE') {
    return { key: 'STALE', label: 'Cần phân tích lại', tone: 'neutral', active: false }
  }
  if (status === 'COMPLETED') {
    return { key: 'COMPLETED', label: 'Đã phân tích', tone: 'positive', active: false }
  }
  if (status === 'DISABLED') {
    return { key: 'DISABLED', label: 'Phân tích AI đang tắt', tone: 'neutral', active: false }
  }
  return { key: 'NOT_ANALYZED', label: 'Chưa phân tích', tone: 'neutral', active: false }
}

export function getScannerMeta(riskLevel) {
  switch (riskLevel) {
    case 'MALICIOUS':
      return { code: 'MALICIOUS', label: 'Rủi ro kỹ thuật cao', tone: 'danger' }
    case 'SUSPICIOUS':
      return { code: 'SUSPICIOUS', label: 'Cảnh báo nội dung', tone: 'warning' }
    case 'SAFE':
      return { code: 'SAFE', label: 'Không thấy mối đe dọa kỹ thuật', tone: 'positive' }
    default:
      return { code: 'UNKNOWN', label: 'Chưa quét kỹ thuật', tone: 'neutral' }
  }
}

export function getRuleSeverityMeta(severity) {
  switch (severity) {
    case 'HIGH':
      return { label: 'Mức cao', tone: 'danger' }
    case 'MEDIUM':
      return { label: 'Mức trung bình', tone: 'warning' }
    case 'LOW':
      return { label: 'Mức thấp', tone: 'info' }
    default:
      return { label: severity || 'Chưa phân loại', tone: 'neutral' }
  }
}

export function formatDateTime(value, { assumeUtc = false } = {}) {
  if (!value) return '—'
  let normalized = value
  if (
    assumeUtc &&
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value) &&
    !/(Z|[+-]\d{2}:\d{2})$/.test(value)
  ) {
    normalized = `${value}Z`
  }
  const date = new Date(normalized)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date)
}

export function formatSalaryRange(min, max) {
  if (!min && !max) return 'Thỏa thuận'
  const fmt = (val) => `${(Number(val) / 1_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} tr`
  if (min && !max) return `Từ ${fmt(min)}`
  if (!min && max) return `Đến ${fmt(max)}`
  return `${fmt(min)} – ${fmt(max)} VNĐ`
}

const JOB_TYPE_LABELS = {
  FULL_TIME: 'Toàn thời gian',
  PART_TIME: 'Bán thời gian',
  INTERNSHIP: 'Thực tập',
  REMOTE: 'Làm việc từ xa',
}

const CATEGORY_LABELS = {
  INFORMATION_TECHNOLOGY: 'Công nghệ thông tin',
  BUSINESS: 'Kinh doanh',
  MARKETING: 'Marketing',
  FINANCE: 'Tài chính & Kế toán',
  DESIGN: 'Thiết kế',
  HUMAN_RESOURCES: 'Nhân sự',
  OTHER: 'Khác',
}

export function formatJobType(jobType) {
  return JOB_TYPE_LABELS[jobType] || jobType || '—'
}

export function formatCategory(category) {
  return CATEGORY_LABELS[category] || category || 'Khác'
}

export function formatCompanyStatus(status) {
  switch (status) {
    case 'APPROVED':
      return { label: 'Hồ sơ DN đã duyệt nội bộ', tone: 'positive' }
    case 'REJECTED':
      return { label: 'Doanh nghiệp bị từ chối', tone: 'danger' }
    default:
      return { label: 'Doanh nghiệp chờ duyệt', tone: 'warning' }
  }
}

export function sanitizeErrorMessage(message) {
  if (!message || typeof message !== 'string') return ''
  const singleLine = message.replace(/\s+/g, ' ').trim()
  if (/Exception:|at\s+com\.|at\s+java\.|Traceback/i.test(singleLine)) {
    return 'Dịch vụ phân tích tạm thời gặp sự cố. Admin vẫn có thể kiểm duyệt thủ công.'
  }
  return singleLine.slice(0, 220)
}

export function isContentHashChanged(listItem, latestView) {
  const listHash = listItem?.hybrid?.contentHash
  const viewHash = latestView?.contentHash
  return Boolean(listHash && viewHash && listHash !== viewHash)
}

export function getAiContentSummary({ analysisStatus, priorityCode, automationState } = {}) {
  if (automationState === 'PENDING') {
    return 'Tin đang chờ trong hàng đợi phân tích AI.'
  }
  if (automationState === 'PROCESSING') {
    return 'Hệ thống đang phân tích nội dung tin tuyển dụng.'
  }
  if (automationState === 'RETRY_PENDING') {
    return 'Tác vụ phân tích gặp lỗi tạm thời và đang chờ hệ thống thử lại.'
  }
  if (automationState === 'FAILED' || analysisStatus === 'UNAVAILABLE') {
    return 'Không thể phân tích tự động do dịch vụ AI không phản hồi. Không mặc định tin là An toàn; Admin vẫn có thể kiểm duyệt thủ công.'
  }
  if (automationState === 'STALE') {
    return 'Nội dung tin vừa thay đổi nên kết quả phân tích cũ không còn hiệu lực. Hãy bấm Phân tích lại nếu cần.'
  }
  if (analysisStatus === 'DISABLED') {
    return 'Tính năng phân tích AI đang tắt. Admin vui lòng tự kiểm tra nội dung và thông tin doanh nghiệp.'
  }
  if (analysisStatus === 'COMPLETED') {
    if (priorityCode === 'SAFE') {
      return 'Chưa phát hiện tín hiệu rủi ro đáng chú ý trong nội dung tin tuyển dụng.'
    }
    if (priorityCode === 'NEEDS_REVIEW') {
      return 'Hệ thống phát hiện tín hiệu rủi ro hoặc dấu hiệu bất thường trong nội dung tin tuyển dụng.'
    }
  }
  return 'Tin chưa có kết quả phân tích AI cho nội dung hiện tại. Admin có thể bấm Phân tích bằng AI hoặc kiểm duyệt thủ công.'
}

export function getRuleCheckDisplay({ analysisStatus, assessment, priorityCode } = {}) {
  if (analysisStatus !== 'COMPLETED' || !assessment) {
    return {
      ready: false,
      ruleHits: [],
      emptyMessage: 'Chưa có kết quả kiểm tra theo quy tắc.',
      mlOnlyNote: '',
    }
  }

  const rawHits = Array.isArray(assessment.ruleHits) ? assessment.ruleHits : []
  const ruleHits = rawHits.map((hit) => {
    const sev = getRuleSeverityMeta(hit.severity)
    return {
      key: `rule-${hit.ruleId}`,
      ruleId: hit.ruleId,
      label: hit.label,
      guidance: hit.reviewGuidance || '',
      tone: sev.tone,
      severityLabel: sev.label,
      countText: hit.matchCount > 1 ? `${hit.matchCount} lần` : '',
    }
  })

  if (ruleHits.length === 0) {
    return {
      ready: true,
      ruleHits: [],
      emptyMessage: 'Không có quy tắc R01–R06 nào được kích hoạt.',
      mlOnlyNote:
        priorityCode === 'NEEDS_REVIEW'
          ? 'Mô hình học máy vẫn phát hiện tín hiệu rủi ro trong nội dung tin tuyển dụng. Vui lòng rà soát thủ công trước khi quyết định.'
          : '',
    }
  }

  return {
    ready: true,
    ruleHits,
    emptyMessage: '',
    mlOnlyNote: '',
  }
}

export function getSecurityScannerAlert(job) {
  if (
    !['MALICIOUS', 'SUSPICIOUS'].includes(job?.scannerRiskLevel) ||
    !job?.scannerWarning
  ) {
    return null
  }
  const meta = getScannerMeta(job.scannerRiskLevel)
  return {
    tone: meta.tone,
    severityLabel: meta.label,
    warning: job.scannerWarning,
  }
}
