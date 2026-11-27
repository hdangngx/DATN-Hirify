import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  ExternalLink,
  Globe,
  MapPin,
  UsersRound,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import JobCard from '../../components/JobCard'
import Pagination from '../../components/Pagination'
import publicService from '../../services/publicService'

const PAGE_SIZE = 6

export default function CompanyDetail() {
  const { id } = useParams()
  const [company, setCompany] = useState(null)
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingJobs, setLoadingJobs] = useState(false)
  const [error, setError] = useState('')
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalJobs, setTotalJobs] = useState(0)
  const [logoError, setLogoError] = useState(false)

  useEffect(() => {
    setPage(0)
    setLogoError(false)
    loadCompany()
  }, [id])

  async function handlePageChange(newPage) {
    setPage(newPage)
    await loadJobs(newPage)
  }

  async function loadCompany() {
    try {
      setLoading(true)
      setError('')
      const companyId = Number(id)
      if (!Number.isFinite(companyId)) {
        setError('Mã công ty không hợp lệ.')
        return
      }

      const [companyData, jobsData] = await Promise.all([
        publicService.getCompanyById(companyId),
        publicService.getCompanyJobs(companyId, 0, PAGE_SIZE),
      ])

      setCompany(companyData)
      setJobs(Array.isArray(jobsData?.content) ? jobsData.content : Array.isArray(jobsData) ? jobsData : [])
      setTotalPages(jobsData?.totalPages ?? 1)
      setTotalJobs(jobsData?.totalElements ?? (Array.isArray(jobsData?.content) ? jobsData.content.length : 0))
    } catch (err) {
      setCompany(null)
      setJobs([])
      setError(
        err?.response?.data?.message || 'Không thể tải thông tin công ty.'
      )
    } finally {
      setLoading(false)
    }
  }

  async function loadJobs(targetPage) {
    try {
      setLoadingJobs(true)
      const companyId = Number(id)
      const jobsData = await publicService.getCompanyJobs(companyId, targetPage, PAGE_SIZE)
      setJobs(Array.isArray(jobsData?.content) ? jobsData.content : Array.isArray(jobsData) ? jobsData : [])
      setTotalPages(jobsData?.totalPages ?? 1)
      setTotalJobs(jobsData?.totalElements ?? 0)
    } catch (err) {
      console.error('Lỗi khi tải việc làm của công ty:', err)
    } finally {
      setLoadingJobs(false)
    }
  }

  if (loading) {
    return (
      <div className="job-market market-detail min-h-screen pb-20">
        <section className="market-detail-banner animate-pulse">
          <div className="container-page market-detail-heading">
            <div className="h-4 w-32 rounded bg-emerald-900/60 mb-6" />
            <div className="flex gap-5 items-center">
              <div className="h-20 w-20 rounded-2xl bg-emerald-900/60" />
              <div className="space-y-3 flex-1">
                <div className="h-7 w-1/3 rounded-lg bg-emerald-900/60" />
                <div className="h-4 w-1/4 rounded bg-emerald-900/60" />
              </div>
            </div>
          </div>
        </section>
        <div className="container-page py-12">
          <div className="h-48 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
        </div>
      </div>
    )
  }

  if (error || !company) {
    return (
      <div className="job-market min-h-[70vh] flex items-center justify-center py-16 px-4">
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center max-w-lg shadow-sm">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400 mb-4">
            <Building2 size={32} />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Không tìm thấy doanh nghiệp</h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{error || 'Công ty này không tồn tại hoặc đã bị tạm ngừng hiển thị.'}</p>
          <Link
            viewTransition
            to="/companies"
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition-all shadow-sm"
          >
            <ArrowLeft size={16} />
            Quay lại danh sách công ty
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="job-market market-detail min-h-screen pb-6 lg:pb-20">
      {/* Editorial Masthead Banner đồng bộ với JobDetail */}
      <section className="market-detail-banner">
        <div className="container-page market-detail-heading" data-enter>
          <Link
            viewTransition
            to="/companies"
            className="market-back inline-flex items-center gap-2 text-sm text-emerald-200 hover:text-white transition-colors"
          >
            <ArrowLeft size={16} />
            Quay lại danh sách công ty
          </Link>
          <div className="mt-5 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex items-start gap-5 min-w-0">
              {company.logoUrl && !logoError ? (
                <img
                  src={company.logoUrl}
                  alt={company.name}
                  onError={() => setLogoError(true)}
                  className="market-detail-logo h-20 w-20 shrink-0 rounded-2xl border border-white/20 bg-white object-contain p-2 shadow-md"
                />
              ) : (
                <div className="market-detail-logo grid h-20 w-20 shrink-0 place-items-center rounded-2xl border border-white/20 bg-emerald-800 text-3xl font-bold text-white shadow-md">
                  {company.name?.charAt(0).toUpperCase() || 'C'}
                </div>
              )}
              <div className="min-w-0">
                <span className="market-job-status mb-2 inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md bg-emerald-800/80 text-emerald-200 border border-emerald-700/60">
                  <Building2 size={13} />
                  Hồ sơ doanh nghiệp đã xác thực
                </span>
                <h1 className="market-detail-title mt-1 text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white">
                  {company.name}
                </h1>
                <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-emerald-100/90">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={15} className="text-emerald-300" />
                    {company.address || 'Chưa cập nhật trụ sở'}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <UsersRound size={15} className="text-emerald-300" />
                    {company.companySize || 'Chưa cập nhật quy mô'}
                  </span>
                </div>
              </div>
            </div>

            {company.website && (
              <div className="market-detail-actions shrink-0">
                <a
                  href={normalizeUrl(company.website)}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold text-sm transition-all shadow-md"
                >
                  <Globe size={16} />
                  Truy cập Website
                  <ExternalLink size={14} />
                </a>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main Content Layout */}
      <div className="container-page grid gap-8 py-10 lg:grid-cols-[minmax(0,1fr)_340px] xl:gap-10">
        <main className="space-y-8">
          {/* Giới thiệu công ty */}
          <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Building2 size={20} className="text-emerald-600 dark:text-emerald-400" />
              Về công ty
            </h2>
            {company.description ? (
              <p className="mt-4 whitespace-pre-line text-base leading-relaxed text-slate-600 dark:text-slate-300">
                {company.description}
              </p>
            ) : (
              <p className="mt-4 text-sm text-slate-400 italic">Doanh nghiệp chưa cập nhật phần thông tin mô tả chi tiết.</p>
            )}
          </section>

          {/* Danh sách việc làm đang mở */}
          <section>
            <div className="mb-6 flex items-end justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Briefcase size={20} className="text-emerald-600 dark:text-emerald-400" />
                  Cơ hội việc làm
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {totalJobs} vị trí đang tuyển dụng tại {company.name}.
                </p>
              </div>
              <Link
                viewTransition
                to="/jobs"
                className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                Xem tất cả việc làm
                <ArrowRight size={15} />
              </Link>
            </div>

            <div className="grid gap-5">
              {loadingJobs ? (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
                  Đang tải danh sách việc làm...
                </div>
              ) : jobs.length > 0 ? (
                jobs.map((job) => <JobCard key={job.id} job={job} />)
              ) : (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center shadow-sm">
                  <Briefcase size={32} className="mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                    Công ty hiện chưa có vị trí nào đang tuyển dụng công khai.
                  </p>
                </div>
              )}
            </div>

            {totalPages > 1 && (
              <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
                <Pagination
                  page={page}
                  totalPages={totalPages}
                  totalElements={totalJobs}
                  pageSize={PAGE_SIZE}
                  onPageChange={handlePageChange}
                />
              </div>
            )}
          </section>
        </main>

        {/* Sidebar Thông tin nhanh */}
        <aside className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm h-fit lg:sticky lg:top-24">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
            Thông tin tổng quan
          </h3>
          <div className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
            <Meta label="Quy mô nhân sự" value={company.companySize || 'Chưa cập nhật'} />
            <Meta label="Trụ sở chính" value={company.address || 'Chưa cập nhật'} />
            <Meta label="Vị trí đang mở" value={`${totalJobs} vị trí`} isHighlight />
            {company.website && (
              <div className="py-3.5">
                <p className="text-xs font-medium text-slate-400">Trang web công ty</p>
                <a
                  href={normalizeUrl(company.website)}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:underline break-all"
                >
                  <Globe size={13} className="shrink-0" />
                  {company.website.replace(/^https?:\/\//, '')}
                  <ExternalLink size={12} className="shrink-0" />
                </a>
              </div>
            )}
          </div>
          <Link
            viewTransition
            to="/jobs"
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            Khám phá việc làm khác
          </Link>
        </aside>
      </div>
    </div>
  )
}

function Meta({ label, value, isHighlight }) {
  return (
    <div className="py-3.5">
      <p className="text-xs font-medium text-slate-400 dark:text-slate-500">{label}</p>
      <p
        className={`mt-1 break-words text-sm font-semibold ${
          isHighlight ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-800 dark:text-slate-200'
        }`}
      >
        {value}
      </p>
    </div>
  )
}

function normalizeUrl(value) {
  if (!value) return '#'
  if (value.startsWith('http://') || value.startsWith('https://')) {
    return value
  }
  return `https://${value}`
}
