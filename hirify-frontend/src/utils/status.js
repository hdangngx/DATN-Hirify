export const statusMap = {
  PENDING: { label: 'Chờ xử lý', tone: 'warning' },
  REVIEWING: { label: 'Đang xem xét', tone: 'neutral' },
  INTERVIEW: { label: 'Phỏng vấn', tone: 'info' },
  ACCEPTED: { label: 'Đã nhận', tone: 'positive' },
  REJECTED: { label: 'Từ chối', tone: 'danger' },
  APPROVED: { label: 'Đã duyệt', tone: 'positive' },
  ACTIVE: { label: 'Hoạt động', tone: 'positive' },
  LOCKED: { label: 'Bị khóa', tone: 'danger' },
  PENDING_APPROVAL: { label: 'Chờ duyệt', tone: 'warning' },
  PUBLISHED: { label: 'Đang tuyển', tone: 'positive' },
  DRAFT: { label: 'Bản nháp', tone: 'neutral' },
  CLOSED: { label: 'Đã đóng', tone: 'neutral' },
}

const roleLabels = {
  ADMIN: 'Quản trị viên',
  CANDIDATE: 'Ứng viên',
  RECRUITER: 'Nhà tuyển dụng',
}

export function roleLabel(role) {
  return roleLabels[role?.replace(/^ROLE_/i, '').toUpperCase()] || role || '—'
}
