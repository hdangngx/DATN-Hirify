export function readPage(payload) {
  if (Array.isArray(payload)) return { content: payload, totalElements: payload.length, totalPages: 1 }
  const content = payload?.content
  const totalElements = payload?.totalElements ?? payload?.page?.totalElements
  const totalPages = payload?.totalPages ?? payload?.page?.totalPages
  if (!Array.isArray(content) || !Number.isSafeInteger(totalElements) || totalElements < 0 ||
      !Number.isSafeInteger(totalPages) || totalPages < 0 || content.length > totalElements ||
      (totalPages === 0 && totalElements !== 0)) throw new Error('Phản hồi phân trang không hợp lệ.')
  return { content, totalElements, totalPages }
}

// Transitional aggregation: fail visibly rather than silently truncating.
export async function collectPages(fetchPage, { pageSize = 100, maxPages = 50, isCurrent = () => true } = {}) {
  const check = () => { if (!isCurrent()) throw new Error('Yêu cầu đã hết hiệu lực.') }
  check()
  const first = readPage(await fetchPage(0, pageSize))
  check()
  if (first.totalPages > maxPages) throw new Error('Dữ liệu vượt giới hạn tổng hợp. Cần API thống kê phía máy chủ.')
  const all = [...first.content]
  for (let page = 1; page < first.totalPages; page++) {
    check()
    const next = readPage(await fetchPage(page, pageSize))
    check()
    if (next.totalElements !== first.totalElements || next.totalPages !== first.totalPages)
      throw new Error('Dữ liệu đã thay đổi trong khi tải. Vui lòng thử lại.')
    all.push(...next.content)
  }
  if (all.length !== first.totalElements || all.some(item => item?.id == null) ||
      new Set(all.map(item => item.id)).size !== all.length)
    throw new Error('Dữ liệu chưa đầy đủ hoặc bị trùng. Vui lòng thử lại.')
  return all
}

export function getRecruiterMetrics(jobs, applications) {
  const count = status => applications.filter(a => a.status === status).length
  const pending = count('PENDING'), reviewing = count('REVIEWING')
  const interview = count('INTERVIEW'), accepted = count('ACCEPTED'), rejected = count('REJECTED')
  const totalApplications = applications.length
  const percent = n => totalApplications ? Math.round(n / totalApplications * 100) : 0
  const publishedJobs = jobs.filter(j => j.status === 'PUBLISHED').length
  return { publishedJobs, totalApplications, pending, reviewing, interview, accepted, rejected,
    openJobs: publishedJobs, newCandidates: totalApplications, pendingReviews: pending + reviewing,
    acceptedCandidates: accepted, interviewRate: percent(interview), acceptedPercent: percent(accepted),
    processedPercent: percent(interview + accepted + rejected) }
}

export function riskLevel(job) {
  return ['SAFE', 'SUSPICIOUS', 'MALICIOUS'].includes(job?.riskLevel) ? job.riskLevel : 'UNKNOWN'
}
export function countRisks(jobs) {
  const counts = { SAFE: 0, SUSPICIOUS: 0, MALICIOUS: 0, UNKNOWN: 0 }
  for (const job of jobs) counts[riskLevel(job)]++
  return counts
}
export function paginate(items, page, size) {
  const totalElements = items.length
  const totalPages = Math.ceil(totalElements / size)
  const safePage = Math.min(Math.max(0, page), Math.max(0, totalPages - 1))
  return { content: items.slice(safePage * size, (safePage + 1) * size), totalElements, totalPages, page: safePage }
}
