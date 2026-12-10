import {
  ArrowRight,
  Briefcase,
  Building2,
  Globe,
  MapPin,
  Search,
  UsersRound,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import Pagination from '../../components/Pagination'
import publicService from '../../services/publicService'

function getErrorMessage(error) {
  if (error?.response?.status === 404) {
    return 'API danh sách công ty chưa được kết nối.'
  }
  return error?.response?.data?.message || 'Không thể tải danh sách công ty.'
}

export default function Companies() {
  const [companies, setCompanies] = useState([])
  const [keyword, setKeyword] = useState('')
  const [searchKeyword, setSearchKeyword] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const latestRequest = useRef(0)
  const PAGE_SIZE = 12

  useEffect(() => {
    loadCompanies()
  }, [searchKeyword, page])

  async function loadCompanies() {
    const requestId = ++latestRequest.current
    try {
      setLoading(true)
      setError('')
      const data = await publicService.getCompanies({
        keyword: searchKeyword,
        page,
        size: PAGE_SIZE,
      })
      if (requestId !== latestRequest.current) return
      if (Array.isArray(data)) {
        setCompanies(data)
        setTotalElements(data.length)
        setTotalPages(data.length > 0 ? Math.ceil(data.length / PAGE_SIZE) : 0)
      } else {
        const content = Array.isArray(data?.content) ? data.content : []
        const rawTotal = data?.totalElements ?? data?.page?.totalElements
        const rawPages = data?.totalPages ?? data?.page?.totalPages
        const total = Number.isFinite(Number(rawTotal)) ? Number(rawTotal) : content.length
        const pages = Number.isFinite(Number(rawPages))
          ? Number(rawPages)
          : total > 0
          ? Math.ceil(total / PAGE_SIZE)
          : 0
        setCompanies(content)
        setTotalElements(total)
        setTotalPages(pages)
      }
    } catch (err) {
      if (requestId !== latestRequest.current) return
      setCompanies([])
      setTotalElements(0)
      setTotalPages(0)
      setError(getErrorMessage(err))
    } finally {
      if (requestId === latestRequest.current) setLoading(false)
    }
  }

  function handleSearch(event) {
    event.preventDefault()
    setPage(0)
    setSearchKeyword(keyword.trim())
  }

  function handleReset() {
    setKeyword('')
    setPage(0)
    setSearchKeyword('')
  }

  return (
    <div className="job-market market-companies min-h-screen pb-20">
      {/* Editorial Masthead Banner đồng bộ với Jobs & Home */}
      <section className="market-search-banner">
        <div className="container-page" data-enter>
          <p className="hx-eyebrow">Doanh nghiệp & Đối tác</p>
          <div className="hx-search-title">
            <h1>Khám phá nơi bạn muốn làm việc.</h1>
            <p>Tìm hiểu doanh nghiệp, quy mô, địa điểm và các cơ hội tuyển dụng đang có trên Hirify.</p>
          </div>
          <form
            onSubmit={handleSearch}
            className="market-search mt-6"
            role="search"
            aria-label="Tìm kiếm doanh nghiệp"
          >
            <label className="market-search-field">
              <Search size={20} className="market-search-icon" aria-hidden="true" />
              <span>
                <span>Tên doanh nghiệp</span>
                <input
                  type="search"
                  value={keyword}
                  onChange={(event) => setKeyword(event.target.value)}
                  placeholder="Nhập tên công ty, tập đoàn hoặc từ khóa..."
                />
              </span>
            </label>
            <button type="submit" className="market-button market-button-primary">
              Tìm kiếm <ArrowRight size={17} aria-hidden="true" />
            </button>
          </form>
        </div>
      </section>

      {/* Main Content Area */}
      <main className="container-page py-10 sm:py-12">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200/80 dark:border-slate-800 pb-5">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {searchKeyword
                ? `Kết quả tìm kiếm cho "${searchKeyword}"`
                : 'Danh sách doanh nghiệp'}
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {searchKeyword
                ? `Tìm thấy ${totalElements} doanh nghiệp phù hợp với từ khóa của bạn.`
                : 'Các doanh nghiệp uy tín đang tuyển dụng nhân tài trên hệ thống Hirify.'}
            </p>
          </div>
          {!loading && !error && (
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
                <Building2 className="w-3.5 h-3.5" />
                {totalElements} doanh nghiệp
              </span>
              {searchKeyword && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  <X size={13} />
                  Xóa bộ lọc
                </button>
              )}
            </div>
          )}
        </div>

        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 dark:border-red-900/50 dark:bg-red-950/20">
            <div className="flex items-start gap-4">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-400">
                <Building2 size={24} />
              </div>
              <div>
                <p className="font-semibold text-red-900 dark:text-red-300">Chưa thể tải doanh nghiệp</p>
                <p className="mt-1 text-sm text-red-700 dark:text-red-400">{error}</p>
                <button
                  onClick={loadCompanies}
                  className="mt-3 text-xs font-semibold text-red-800 dark:text-red-300 underline"
                >
                  Thử lại
                </button>
              </div>
            </div>
          </div>
        )}

        {loading && <CompanySkeleton />}

        {!loading && !error && companies.length === 0 && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-16 text-center shadow-sm">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 mb-4">
              <Building2 size={32} />
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">Không tìm thấy doanh nghiệp</h3>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              Không có công ty nào khớp với từ khóa tìm kiếm. Thử tìm với tên hoặc từ khóa khác.
            </p>
            {searchKeyword && (
              <button
                onClick={handleReset}
                className="mt-6 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-all shadow-sm"
              >
                Xóa tìm kiếm
              </button>
            )}
          </div>
        )}

        {!loading && !error && companies.length > 0 && (
          <div className="space-y-8">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4">
              {companies.map((company) => (
                <CompanyCard key={company.id} company={company} />
              ))}
            </div>
            {totalPages > 1 && (
              <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
                <Pagination
                  page={page}
                  totalPages={totalPages}
                  totalElements={totalElements}
                  pageSize={PAGE_SIZE}
                  onPageChange={setPage}
                />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}

function CompanyCard({ company }) {
  const [logoError, setLogoError] = useState(false)

  return (
    <Link
      viewTransition
      to={`/companies/${company.id}`}
      className="group flex h-full flex-col justify-between rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm hover:shadow-lg hover:border-emerald-500/50 dark:hover:border-emerald-500/50 hover:-translate-y-1 transition-all duration-200"
    >
      <div>
        {/* Header card: Logo + Tên + Website */}
        <div className="flex items-start gap-4">
          {company.logoUrl && !logoError ? (
            <img
              src={company.logoUrl}
              alt={company.name}
              onError={() => setLogoError(true)}
              className="h-16 w-16 shrink-0 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white object-contain p-1.5 shadow-xs"
            />
          ) : (
            <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border border-emerald-200/80 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-xl font-bold text-emerald-700 dark:text-emerald-400 shadow-xs">
              {company.name?.charAt(0).toUpperCase() || 'C'}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h3 className="line-clamp-2 text-lg font-bold leading-snug text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
              {company.name}
            </h3>
            {company.website && (
              <p className="mt-1 flex items-center gap-1 truncate text-xs text-slate-400 dark:text-slate-500">
                <Globe size={12} className="shrink-0" />
                <span className="truncate">{company.website.replace(/^https?:\/\//, '')}</span>
              </p>
            )}
          </div>
        </div>

        {/* Thông tin phụ: Địa chỉ, Quy mô */}
        <div className="mt-6 space-y-2.5 border-t border-slate-100 dark:border-slate-800/80 pt-4 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-start gap-2">
            <MapPin size={15} className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span className="line-clamp-2 leading-relaxed">{company.address || 'Chưa cập nhật địa điểm'}</span>
          </div>
          <div className="flex items-center gap-2">
            <UsersRound size={15} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{company.companySize || 'Chưa cập nhật quy mô'}</span>
          </div>
        </div>
      </div>

      {/* Footer card: Vị trí đang mở + Nút xem */}
      <div className="mt-6 border-t border-slate-100 dark:border-slate-800/80 pt-4">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-100 dark:border-emerald-900/60 text-xs font-semibold">
            <Briefcase size={13} className="shrink-0" />
            {company.openJobs ?? 0} vị trí đang tuyển
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
            Chi tiết
            <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
          </span>
        </div>
      </div>
    </Link>
  )
}

function CompanySkeleton() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4">
      {[1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
        <div
          key={item}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm animate-pulse flex flex-col justify-between"
        >
          <div>
            <div className="flex gap-4 items-start">
              <div className="h-16 w-16 shrink-0 rounded-2xl bg-slate-100 dark:bg-slate-800" />
              <div className="flex-1 space-y-2">
                <div className="h-5 w-3/4 rounded-md bg-slate-100 dark:bg-slate-800" />
                <div className="h-3 w-1/2 rounded-md bg-slate-100 dark:bg-slate-800" />
              </div>
            </div>
            <div className="mt-6 space-y-2.5 border-t border-slate-100 dark:border-slate-800 pt-4">
              <div className="h-4 w-5/6 rounded-md bg-slate-100 dark:bg-slate-800" />
              <div className="h-4 w-2/3 rounded-md bg-slate-100 dark:bg-slate-800" />
            </div>
          </div>
          <div className="mt-6 border-t border-slate-100 dark:border-slate-800 pt-4 flex justify-between items-center">
            <div className="h-7 w-28 rounded-xl bg-slate-100 dark:bg-slate-800" />
            <div className="h-4 w-14 rounded-md bg-slate-100 dark:bg-slate-800" />
          </div>
        </div>
      ))}
    </div>
  )
}
