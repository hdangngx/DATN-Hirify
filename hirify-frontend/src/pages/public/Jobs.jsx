import {
  ChevronDown,
  Filter,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import JobCard from '../../components/JobCard'
import JobSearchForm from '../../components/JobSearchForm'
import Pagination from '../../components/Pagination'
import publicJobService from '../../services/publicJobService'
import { jobCategories, jobTypes } from './jobLabels'

const categoryOptions = [{ value: '', label: 'Tất cả ngành nghề' }, ...jobCategories]

const salaryOptions = [
  { value: '', label: 'Tất cả mức lương', minSalary: '', maxSalary: '' },
  { value: 'under15', label: 'Dưới 15 triệu', minSalary: '', maxSalary: 15000000 },
  { value: '15-25', label: '15 - 25 triệu', minSalary: 15000000, maxSalary: 25000000 },
  { value: '25-40', label: '25 - 40 triệu', minSalary: 25000000, maxSalary: 40000000 },
  { value: 'over40', label: 'Trên 40 triệu', minSalary: 40000000, maxSalary: '' },
]

const legacyCategoryMap = {
  'Công nghệ thông tin': 'INFORMATION_TECHNOLOGY',
  'Kinh doanh': 'BUSINESS',
  'Marketing': 'MARKETING',
  'Tài chính': 'FINANCE',
  'Thiết kế': 'DESIGN',
  'Nhân sự': 'HUMAN_RESOURCES',
  'Khác': 'OTHER',
}

function normalizeCategory(value) {
  if (!value) return ''
  return legacyCategoryMap[value] || value
}

const legacyJobTypeMap = {
  full_time: 'FULL_TIME',
  'full-time': 'FULL_TIME',
  'toàn thời gian': 'FULL_TIME',
  toan_thoi_gian: 'FULL_TIME',
  part_time: 'PART_TIME',
  'part-time': 'PART_TIME',
  'bán thời gian': 'PART_TIME',
  ban_thoi_gian: 'PART_TIME',
  internship: 'INTERNSHIP',
  intern: 'INTERNSHIP',
  'thực tập': 'INTERNSHIP',
  thuc_tap: 'INTERNSHIP',
  remote: 'REMOTE',
  'làm từ xa': 'REMOTE',
  'từ xa': 'REMOTE',
  tu_xa: 'REMOTE',
}

const ALLOWED_JOB_TYPES = new Set([
  'FULL_TIME',
  'PART_TIME',
  'INTERNSHIP',
  'REMOTE',
])

function normalizeJobType(value) {
  if (value == null) return ''
  const key = String(value)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
  const mapped = legacyJobTypeMap[key]
  if (mapped) return mapped
  const enumValue = key.toUpperCase().replace(/[\s-]+/g, '_')
  return ALLOWED_JOB_TYPES.has(enumValue) ? enumValue : ''
}

export default function Jobs() {
  const [params, setParams] = useSearchParams()
  const [keyword, setKeyword] = useState(
    params.get('keyword') || params.get('q') || ''
  )
  const [location, setLocation] = useState(params.get('location') || '')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [pageInfo, setPageInfo] = useState({
    number: 0,
    totalPages: 0,
    totalElements: 0,
    first: true,
    last: true,
  })

  const category = normalizeCategory(params.get('category') || '')
  const rawTypes = [...params.getAll('type'), ...params.getAll('jobTypes')]
  const selectedJobTypes = [...new Set(rawTypes.map(normalizeJobType).filter(Boolean))]
  const salary = params.get('salary') || ''
  const sort = params.get('sort') || 'newest'
  const activeFilterCount = Number(Boolean(category)) + selectedJobTypes.length + Number(Boolean(salary))

  useEffect(() => {
    setKeyword(params.get('keyword') || params.get('q') || '')
    setLocation(params.get('location') || '')
    loadJobs()
  }, [params])

  async function loadJobs() {
    try {
      setLoading(true)
      setError('')
      const selectedSalary =
        salaryOptions.find((item) => item.value === salary) || salaryOptions[0]
      const data = await publicJobService.getJobs({
        keyword: params.get('keyword') || params.get('q') || '',
        location: params.get('location') || '',
        category,
        jobTypes: selectedJobTypes,
        minSalary: selectedSalary.minSalary,
        maxSalary: selectedSalary.maxSalary,
        page: Number(params.get('page') || 0),
        size: 10,
        sortBy: sort === 'salary' ? 'maxSalary' : 'createdAt',
        sortDir: 'desc',
      })

      // Lấy danh sách jobs an toàn
      const jobsList = Array.isArray(data?.content)
        ? data.content
        : Array.isArray(data)
        ? data
        : []
      setJobs(jobsList)

      // Xử lý lấy totalElements tương thích cả VIA_DTO (data.page.totalElements) và flat (data.totalElements)
      const totalElements =
        data?.totalElements ??
        data?.page?.totalElements ??
        (jobsList.length > 0 ? jobsList.length : (Array.isArray(data) ? data.length : 0))

      const totalPages =
        data?.totalPages ??
        data?.page?.totalPages ??
        (totalElements > 0 ? Math.ceil(totalElements / 10) : 1)

      const pageNumber =
        data?.number ??
        data?.page?.number ??
        0

      setPageInfo({
        number: pageNumber,
        totalPages: totalPages,
        totalElements: totalElements,
        first: data?.first ?? (pageNumber === 0),
        last: data?.last ?? (pageNumber >= totalPages - 1),
      })
    } catch (err) {
      setJobs([])
      setError(
        err?.response?.data?.message ||
          'Không thể tải danh sách việc làm. Vui lòng thử lại.'
      )
    } finally {
      setLoading(false)
    }
  }

  function handleSearch(event) {
    event.preventDefault()
    const next = new URLSearchParams(params)
    setOrDelete(next, 'keyword', keyword.trim())
    next.delete('q')
    setOrDelete(next, 'location', location.trim())
    next.set('page', '0')
    setParams(next)
  }

  function handleCategory(value) {
    const next = new URLSearchParams(params)
    setOrDelete(next, 'category', value)
    next.set('page', '0')
    setParams(next)
  }

  function handleJobType(value) {
    const normalizedValue = normalizeJobType(value)
    if (!normalizedValue) return

    const next = new URLSearchParams(params)
    const current = [
      ...next.getAll('type'),
      ...next.getAll('jobTypes'),
    ]
      .map(normalizeJobType)
      .filter(Boolean)

    const uniqueCurrent = [...new Set(current)]
    next.delete('type')
    next.delete('jobTypes')

    let updatedList = []
    if (uniqueCurrent.includes(normalizedValue)) {
      updatedList = uniqueCurrent.filter((item) => item !== normalizedValue)
    } else {
      updatedList = [...uniqueCurrent, normalizedValue]
    }

    updatedList.forEach((item) => next.append('type', item))
    next.set('page', '0')
    setParams(next)
  }

  function handleSalary(value) {
    const next = new URLSearchParams(params)
    setOrDelete(next, 'salary', value)
    next.set('page', '0')
    setParams(next)
  }

  function handleSort(value) {
    const next = new URLSearchParams(params)
    setOrDelete(next, 'sort', value === 'newest' ? '' : value)
    next.set('page', '0')
    setParams(next)
  }

  function changePage(page) {
    const next = new URLSearchParams(params)
    next.set('page', String(page))
    setParams(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function reset() {
    setKeyword('')
    setLocation('')
    setParams({})
  }

  return (
    <div className="job-market market-jobs min-h-screen pb-20">
      <section className="market-search-banner">
        <div className="container-page" data-enter>
          <h1>Tìm việc làm phù hợp</h1>
          <p>Tìm theo vị trí, kỹ năng hoặc công ty. Thu hẹp kết quả theo nhu cầu của bạn.</p>
          <JobSearchForm
            keyword={keyword}
            location={location}
            onKeywordChange={setKeyword}
            onLocationChange={setLocation}
            onSubmit={handleSearch}
            label="Tìm kiếm"
          />
        </div>
      </section>

      <div className="container-page market-list-layout">
        {/* Bộ lọc Sidebar */}
        <aside className="card market-filters h-fit lg:sticky lg:top-24">
          <button
            type="button"
            aria-expanded={filtersOpen}
            aria-controls="job-filters"
            onClick={() => setFiltersOpen((open) => !open)}
            className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl px-4 font-semibold text-ink lg:hidden"
          >
            <span className="flex items-center gap-2">
              <SlidersHorizontal size={19} aria-hidden="true" />
              Bộ lọc{activeFilterCount > 0 && ` (${activeFilterCount})`}
            </span>
            <ChevronDown size={18} aria-hidden="true" className={filtersOpen ? 'rotate-180' : ''} />
          </button>
          <div id="job-filters" className={`${filtersOpen ? 'block' : 'hidden'} px-4 pb-4 lg:block lg:p-6`}>
            <div className="flex items-center justify-between gap-3">
              <div className="hidden items-center gap-2 font-semibold text-ink lg:flex">
                <SlidersHorizontal size={19} />
                Bộ lọc
              </div>
              <button
                type="button"
                onClick={reset}
                className="ml-auto min-h-8 text-sm font-semibold text-jade-700 hover:text-jade-900"
              >
                Xóa tất cả
              </button>
            </div>

            <div className="mt-6 border-t border-[#e9ece6] pt-5">
              <label htmlFor="job-category" className="label">Ngành nghề</label>
              <select
                id="job-category"
                className="input"
                value={category}
                onChange={(event) => handleCategory(event.target.value)}
              >
                {categoryOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-6 border-t border-[#e9ece6] pt-5">
              <p id="job-type-label" className="label">Hình thức làm việc</p>
              <div role="group" aria-labelledby="job-type-label" className="grid gap-3">
                {jobTypes.map((type) => (
                  <label
                    key={type.value}
                    className="flex cursor-pointer items-center gap-3 text-base text-[#60695d]"
                  >
                    <input
                      type="checkbox"
                      checked={selectedJobTypes.includes(type.value)}
                      onChange={() => handleJobType(type.value)}
                      className="h-5 w-5 rounded border-slate-300 text-jade-700 focus:ring-jade-500"
                    />
                    {type.label}
                  </label>
                ))}
              </div>
            </div>

            <div className="mt-6 border-t border-[#e9ece6] pt-5">
              <p id="job-salary-label" className="label">Mức lương</p>
              <div role="group" aria-labelledby="job-salary-label" className="grid gap-2">
                {salaryOptions.map((option) => {
                  const active = salary === option.value
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => handleSalary(option.value)}
                      aria-pressed={active}
                      className={`rounded-lg border px-4 py-3 text-left text-base transition ${
                        active
                          ? 'border-jade-400 bg-jade-50 font-semibold text-jade-800'
                          : 'border-transparent text-[#60695d] hover:bg-[#f5f7f3]'
                      }`}
                    >
                      {option.label}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </aside>

        {/* Danh sách bài đăng & Phân trang */}
        <section aria-label="Kết quả tìm việc" className="min-w-0">
          <div className="market-results-heading">
            <div>
              <h2 className="market-results-count">
                {loading
                  ? 'Đang tải việc làm...'
                  : `${pageInfo.totalElements || jobs.length} việc làm`}
              </h2>
            </div>

            <select
              aria-label="Sắp xếp việc làm"
              className="input market-sort"
              value={sort}
              onChange={(event) => handleSort(event.target.value)}
            >
              <option value="newest">Mới nhất</option>
              <option value="salary">Lương cao nhất</option>
            </select>
          </div>

          {error && (
            <div className="card p-8">
              <div className="flex items-start gap-4">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-red-50 text-red-600">
                  <Filter size={22} />
                </div>
                <div>
                  <p className="font-semibold text-ink">Không thể tải việc làm</p>
                  <p className="mt-1 text-base text-muted">{error}</p>
                  <button
                    type="button"
                    onClick={loadJobs}
                    className="mt-4 font-semibold text-jade-700"
                  >
                    Thử lại
                  </button>
                </div>
              </div>
            </div>
          )}

          {loading && !error && (
            <div className="grid gap-5">
              {[1, 2, 3].map((item) => (
                <JobSkeleton key={item} />
              ))}
            </div>
          )}

          {!loading && !error && jobs.length > 0 && (
            <>
              <div className="grid gap-5">
                {jobs.map((job) => (
                  <JobCard key={job.id} job={job} />
                ))}
              </div>

              <div className="mt-8">
                <Pagination
                  page={pageInfo.number}
                  totalPages={pageInfo.totalPages}
                  totalElements={pageInfo.totalElements}
                  pageSize={10}
                  onPageChange={changePage}
                />
              </div>
            </>
          )}

          {!loading && !error && jobs.length === 0 && (
            <div className="card px-4 py-14 text-center">
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-jade-50 text-jade-600">
                <Search size={29} />
              </div>
              <h3 className="mt-5 text-xl font-semibold text-ink">
                Chưa có việc làm phù hợp
              </h3>
              <p className="mx-auto mt-2 max-w-md text-base text-muted">
                Thử thay đổi từ khóa, địa điểm, ngành nghề, hình thức làm việc hoặc mức lương.
              </p>
              <button type="button" onClick={reset} className="btn-secondary mt-6">
                <X size={16} />
                Xóa bộ lọc
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

function JobSkeleton() {
  return (
    <div className="card animate-pulse p-7">
      <div className="flex gap-5">
        <div className="h-16 w-16 rounded-xl bg-slate-100" />
        <div className="flex-1">
          <div className="h-6 w-2/3 rounded bg-slate-100" />
          <div className="mt-3 h-4 w-1/3 rounded bg-slate-100" />
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="h-16 rounded-xl bg-slate-100" />
            <div className="h-16 rounded-xl bg-slate-100" />
            <div className="h-16 rounded-xl bg-slate-100" />
          </div>
        </div>
      </div>
    </div>
  )
}

function setOrDelete(params, key, value) {
  if (value) {
    params.set(key, value)
  } else {
    params.delete(key)
  }
}