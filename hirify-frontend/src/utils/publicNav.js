export const PUBLIC_BASE_NAV_ITEMS = [
  { to: '/', label: 'Trang chủ', end: true },
  { to: '/jobs', label: 'Việc làm' },
  { to: '/companies', label: 'Công ty' },
]

const DEFAULT_ROLE_NAV_ITEMS = [
  { to: '/candidate/cv', label: 'CV của tôi' },
  { to: '/candidate/ai', label: 'Trợ lý nghề nghiệp' },
]

export function getPublicNavItems(role) {
  const normalizedRole =
    typeof role === 'string'
      ? role.replace(/^ROLE_/i, '').trim().toLowerCase()
      : ''

  if (normalizedRole === 'admin') {
    return [
      ...PUBLIC_BASE_NAV_ITEMS,
      { to: '/admin', label: 'Quản trị hệ thống' },
    ]
  }

  if (normalizedRole === 'recruiter') {
    return [
      ...PUBLIC_BASE_NAV_ITEMS,
      { to: '/recruiter', label: 'Quản lý tuyển dụng' },
    ]
  }

  return [...PUBLIC_BASE_NAV_ITEMS, ...DEFAULT_ROLE_NAV_ITEMS]
}
