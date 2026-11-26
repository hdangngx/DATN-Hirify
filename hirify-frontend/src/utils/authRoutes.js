export function getDashboardPath(role) {
  switch (role) {
    case 'candidate': return '/candidate'
    case 'recruiter': return '/recruiter'
    case 'admin': return '/admin'
    default: return '/'
  }
}

// Only restore internal routes belonging to the verified user's role.
export function getPostLoginPath(role, from) {
  const home = getDashboardPath(role)
  if (home === '/' || typeof from !== 'string' || !from.startsWith('/') || from.startsWith('//')) return home
  try {
    const url = new URL(from, 'https://hirify.invalid')
    if (url.origin !== 'https://hirify.invalid') return home
    if (url.pathname !== home && !url.pathname.startsWith(home + '/')) return home
    return url.pathname + url.search + url.hash
  } catch {
    return home
  }
}
