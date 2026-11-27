export const ACTIVE_AUTOMATION_STATES = new Set(['PENDING', 'PROCESSING', 'RETRY_PENDING'])

export function isAutomationActive(automation) {
  return Boolean(automation?.state && ACTIVE_AUTOMATION_STATES.has(automation.state))
}

export function shouldPollHybridView(hybridView, jobStatus) {
  if (jobStatus !== 'PENDING_APPROVAL') return false
  return isAutomationActive(hybridView?.automation)
}

export function formatMlScore100(mlScore) {
  if (mlScore == null) return null
  const num = Number(mlScore)
  if (!Number.isFinite(num)) return null
  return Math.max(0, Math.min(100, num * 100))
}

export function formatMlScoreLabel(mlScore) {
  const scaled = formatMlScore100(mlScore)
  if (scaled == null) return '—'
  return `${scaled.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} / 100`
}

export function getPriorityMeta(reviewPriority, analysisStatus) {
  if (analysisStatus !== 'COMPLETED') {
    return {
      code: 'UNSET',
      label: 'Chưa có mức ưu tiên',
      shortLabel: 'Chưa đánh giá',
      tone: 'neutral',
      description: 'Chưa có kết quả Hybrid hợp lệ cho nội dung hiện tại.',
    }
  }
  switch (reviewPriority) {
    case 'HIGH':
      return {
        code: 'HIGH',
        label: 'Ưu tiên kiểm duyệt cao',
        shortLabel: 'Ưu tiên cao',
        tone: 'danger',
        description: 'Có tín hiệu cần Admin rà soát kỹ trước khi quyết định (không phải kết luận lừa đảo).',
      }
    case 'ELEVATED':
      return {
        code: 'ELEVATED',
        label: 'Cần chú ý',
        shortLabel: 'Cần chú ý',
        tone: 'warning',
        description: 'Vượt ngưỡng tham chiếu hoặc có dấu hiệu trung bình cần đối chiếu nội dung.',
      }
    case 'STANDARD':
      return {
        code: 'STANDARD',
        label: 'Kiểm duyệt thông thường',
        shortLabel: 'Thông thường',
        tone: 'neutral',
        description: 'Không kích hoạt cảnh báo ưu tiên cao, vẫn cần Admin kiểm duyệt thủ công (không đồng nghĩa tin an toàn).',
      }
    default:
      return {
        code: 'UNSET',
        label: 'Chưa có mức ưu tiên',
        shortLabel: 'Chưa đánh giá',
        tone: 'neutral',
        description: 'Chưa có mức ưu tiên hợp lệ.',
      }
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
    return { key: 'DISABLED', label: 'Hybrid ML đang tắt', tone: 'neutral', active: false }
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
      return { label: 'Doanh nghiệp đã xác minh', tone: 'positive' }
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
