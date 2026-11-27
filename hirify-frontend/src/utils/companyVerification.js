export const COMPANY_VERIFICATION_STATUS_META = {
  NO_CONFLICT_FOUND: {
    code: 'NO_CONFLICT_FOUND',
    label: 'Không phát hiện mâu thuẫn',
    shortLabel: 'Không mâu thuẫn',
    tone: 'safe',
    badgeClass: 'border-[#c5e0ce] bg-[#eef7f1] text-[#175c36]',
    description: 'Dữ liệu kiểm tra hiện có không mâu thuẫn với các tiêu chí của quy tắc.',
  },
  NEEDS_REVIEW: {
    code: 'NEEDS_REVIEW',
    label: 'Cần xác minh thêm',
    shortLabel: 'Cần xác minh',
    tone: 'danger',
    badgeClass: 'border-[#f1b8b5] bg-[#fdf1f0] text-[#9b1c1c]',
    description: 'Có dấu hiệu hoặc mâu thuẫn cần admin rà soát trực tiếp trước khi quyết định.',
  },
  INSUFFICIENT_DATA: {
    code: 'INSUFFICIENT_DATA',
    label: 'Thiếu dữ liệu',
    shortLabel: 'Thiếu dữ liệu',
    tone: 'warning',
    badgeClass: 'border-[#f3d9a4] bg-[#fef9ec] text-[#92400e]',
    description: 'Thiếu thông tin khai báo cần thiết (như website); không coi dữ liệu thiếu là lừa đảo.',
  },
  NOT_EVALUATED: {
    code: 'NOT_EVALUATED',
    label: 'Chưa thể đánh giá',
    shortLabel: 'Chưa đánh giá',
    tone: 'neutral',
    badgeClass: 'border-[#d6ddd2] bg-[#f4f6f2] text-[#4b5847]',
    description: 'Chưa có nguồn tham chiếu độc lập phù hợp để đối chiếu danh tính doanh nghiệp.',
  },
}

const MEMBERSHIP_STATUS_LABELS = {
  APPROVED: 'Đã duyệt đại diện',
  PENDING: 'Chờ duyệt đại diện',
  REJECTED: 'Bị từ chối đại diện',
}

const FINDING_SEVERITY_LABELS = {
  HIGH: { label: 'Cần rà soát cao', className: 'border-[#f1b8b5] bg-[#fdf1f0] text-[#9b1c1c]' },
  MEDIUM: { label: 'Cần lưu ý', className: 'border-[#f3d9a4] bg-[#fef9ec] text-[#92400e]' },
  INFO: { label: 'Thông tin ngữ cảnh', className: 'border-[#d6ddd2] bg-[#f4f6f2] text-[#4b5847]' },
}

export function getCompanyVerificationStatusMeta(status) {
  const key = typeof status === 'string' ? status.toUpperCase() : 'NOT_EVALUATED'
  return COMPANY_VERIFICATION_STATUS_META[key] || COMPANY_VERIFICATION_STATUS_META.NOT_EVALUATED
}

export function getMembershipStatusLabel(status) {
  const key = typeof status === 'string' ? status.toUpperCase() : ''
  return MEMBERSHIP_STATUS_LABELS[key] || status || 'Không rõ'
}

export function getFindingSeverityMeta(severity) {
  const key = typeof severity === 'string' ? severity.toUpperCase() : 'INFO'
  return FINDING_SEVERITY_LABELS[key] || FINDING_SEVERITY_LABELS.INFO
}

export function formatVerificationSourceLabel(source) {
  if (!source || source === 'NONE') {
    return 'Chưa cấu hình nguồn tham chiếu độc lập (NONE)'
  }
  if (source === 'INTERNAL_DB_DECLARED') {
    return 'Dữ liệu khai báo nội bộ (PostgreSQL)'
  }
  return source
}

export function findRuleResult(verification, ruleId) {
  const rules = Array.isArray(verification?.rules) ? verification.rules : []
  return rules.find((r) => r?.ruleId === ruleId) || null
}
