import {
  Bookmark,
  BriefcaseBusiness,
  Building2,
  Clock3,
  MapPin,
  WalletCards,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { getSavedJobIds, SAVED_JOBS_KEY } from '../utils/candidateData'

export default function JobCard({
  job,
  showMatch = false,
}) {
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    setSaved(getSavedJobIds().includes(Number(job.id)))
  }, [job.id])

  function toggleSaved() {
    const id = Number(job.id)
    if (!Number.isFinite(id)) return

    const ids = getSavedJobIds()
    const next = ids.includes(id)
      ? ids.filter((item) => item !== id)
      : [...ids, id]

    localStorage.setItem(SAVED_JOBS_KEY, JSON.stringify(next))
    setSaved(next.includes(id))
    window.dispatchEvent(new Event('hirify:saved-jobs-changed'))
  }

  const company =
    typeof job.company === 'object'
      ? job.company
      : null

  const companyName =
    company?.name ||
    job.company ||
    'Chưa cập nhật công ty'

  const companyId =
    company?.id ||
    job.companyId

  const companyLogo =
    company?.logoUrl ||
    null

  const skills = Array.isArray(job.skills)
    ? job.skills
        .map((skill) =>
          typeof skill === 'string'
            ? skill
            : skill?.name,
        )
        .filter(Boolean)
    : Array.isArray(job.tags)
      ? job.tags
      : []

  const salary =
    job.salary ||
    formatSalary(
      job.minSalary,
      job.maxSalary,
    )

  const posted =
    job.posted ||
    formatPosted(job.createdAt)

  return (
    <article className="card card-hover h-full p-6 sm:p-7">
      <div className="flex gap-5 sm:gap-6">
        {companyLogo ? (
          <img
            src={companyLogo}
            alt={companyName}
            className="h-16 w-16 shrink-0 rounded-xl border border-[#dde2d9] bg-white object-cover"
          />
        ) : (
          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl border border-[#dde2d9] bg-jade-50 text-xl font-semibold text-jade-800">
            {companyName
              ?.charAt(0)
              .toUpperCase() || 'C'}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <Link
                viewTransition
                to={`/jobs/${job.id}`}
                className="text-xl font-semibold leading-8 tracking-[-0.015em] text-ink transition hover:text-jade-700"
              >
                {job.title}
              </Link>

              {companyId ? (
                <Link
                  viewTransition
                  to={`/companies/${companyId}`}
                  className="mt-1.5 flex w-fit items-center gap-2 text-base font-semibold text-[#5c6559] transition hover:text-jade-700"
                >
                  <Building2 size={17} />
                  {companyName}
                </Link>
              ) : (
                <p className="mt-1.5 flex items-center gap-2 text-base font-semibold text-[#5c6559]">
                  <Building2 size={17} />
                  {companyName}
                </p>
              )}
            </div>

            {showMatch &&
              job.matchScore && (
                <span className="w-fit shrink-0 rounded-lg bg-jade-100 px-3 py-2 text-sm font-semibold text-jade-800">
                  Phù hợp {job.matchScore}%
                </span>
              )}
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <MetaItem
              icon={MapPin}
              label="Địa điểm"
              value={
                job.location ||
                'Chưa cập nhật'
              }
            />

            <MetaItem
              icon={WalletCards}
              label="Mức lương"
              value={salary}
              strong
            />

            <MetaItem
              icon={Clock3}
              label="Đăng tuyển"
              value={posted}
            />
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {job.status && (
              <span className="rounded-lg bg-jade-50 px-3.5 py-2 text-sm font-medium text-jade-800">
                {formatStatus(job.status)}
              </span>
            )}

            {job.type && (
              <span className="rounded-lg bg-[#f3f5f1] px-3.5 py-2 text-sm font-medium text-[#5f685c]">
                <BriefcaseBusiness
                  size={14}
                  className="mr-1 inline"
                />
                {job.type}
              </span>
            )}

            {job.category && (
              <span className="rounded-lg bg-[#f3f5f1] px-3.5 py-2 text-sm font-medium text-[#5f685c]">
                {job.category}
              </span>
            )}

            {skills
              .slice(0, 4)
              .map((skill) => (
                <span
                  key={skill}
                  className="rounded-lg bg-[#f3f5f1] px-3.5 py-2 text-sm font-medium text-[#5f685c]"
                >
                  {skill}
                </span>
              ))}
          </div>

          {showMatch &&
            Array.isArray(job.reasons) &&
            job.reasons.length > 0 && (
              <p className="mt-5 rounded-xl bg-jade-50 px-4 py-3.5 text-base leading-7 text-[#5c6657]">
                {job.reasons.join(' · ')}
              </p>
            )}

          <div className="mt-6 flex flex-col gap-3 border-t border-[#edf0eb] pt-5 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={toggleSaved}
              className={`inline-flex items-center gap-2 text-base font-medium transition ${saved ? 'text-jade-700' : 'text-muted hover:text-ink'}`}
            >
              <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} />
              {saved ? 'Đã lưu' : 'Lưu việc'}
            </button>

            <div className="flex items-center gap-5">
              {job.deadline && (
                <span className="text-sm text-muted">
                  Hạn{' '}
                  {formatDate(job.deadline)}
                </span>
              )}

              <Link
                viewTransition
                to={`/jobs/${job.id}`}
                className="font-semibold text-jade-700 transition hover:text-jade-900"
              >
                Xem chi tiết →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </article>
  )
}

function MetaItem({
  icon: Icon,
  label,
  value,
  strong = false,
}) {
  return (
    <div className="rounded-xl border border-[#e7eae4] bg-[#fafbf9] px-3.5 py-3">
      <div className="flex items-center gap-2 text-sm font-medium text-[#7a8377]">
        <Icon
          size={16}
          strokeWidth={1.8}
        />
        {label}
      </div>

      <p
        className={`mt-1.5 text-base leading-6 ${
          strong
            ? 'font-semibold text-ink'
            : 'font-medium text-[#4e574c]'
        }`}
      >
        {value}
      </p>
    </div>
  )
}

function formatSalary(
  minSalary,
  maxSalary,
) {
  const format = (value) =>
    Number(value).toLocaleString(
      'vi-VN',
    )

  if (minSalary && maxSalary) {
    return `${format(minSalary)} - ${format(maxSalary)} đ`
  }

  if (minSalary) {
    return `Từ ${format(minSalary)} đ`
  }

  if (maxSalary) {
    return `Đến ${format(maxSalary)} đ`
  }

  return 'Thỏa thuận'
}

function formatPosted(createdAt) {
  if (!createdAt) {
    return 'Mới đăng'
  }

  const created = new Date(createdAt)

  if (Number.isNaN(created.getTime())) {
    return 'Mới đăng'
  }

  const difference =
    Date.now() - created.getTime()

  const days = Math.floor(
    difference /
      (1000 * 60 * 60 * 24),
  )

  if (days <= 0) {
    return 'Hôm nay'
  }

  if (days === 1) {
    return '1 ngày trước'
  }

  if (days < 30) {
    return `${days} ngày trước`
  }

  return created.toLocaleDateString(
    'vi-VN',
  )
}

function formatDate(value) {
  if (!value) return ''

  const date = new Date(
    `${value}T00:00:00`,
  )

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return date.toLocaleDateString(
    'vi-VN',
  )
}

function formatStatus(status) {
  const labels = {
    DRAFT: 'Nháp',
    PUBLISHED: 'Đang tuyển',
    CLOSED: 'Đã đóng',
  }

  return labels[status] || status
}

function formatJobType(value) {
  const labels = {
    FULL_TIME: 'Toàn thời gian',
    PART_TIME: 'Bán thời gian',
    INTERNSHIP: 'Thực tập',
    REMOTE: 'Làm từ xa',
  }

  return labels[value] || value
}

function formatJobCategory(value) {
  const labels = {
    INFORMATION_TECHNOLOGY:
      'Công nghệ thông tin',
    BUSINESS: 'Kinh doanh',
    MARKETING: 'Marketing',
    FINANCE: 'Tài chính',
    DESIGN: 'Thiết kế',
    HUMAN_RESOURCES: 'Nhân sự',
    OTHER: 'Khác',
  }

  return labels[value] || value
}