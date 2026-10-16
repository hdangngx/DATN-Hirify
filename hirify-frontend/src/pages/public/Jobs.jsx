import {
  ChevronLeft,
  ChevronRight,
  Filter,
  MapPin,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import JobCard from '../../components/JobCard'
import publicJobService from '../../services/publicJobService'

const categoryOptions = [
  {
    value: '',
    label: 'Tất cả ngành nghề',
  },
  {
    value: 'INFORMATION_TECHNOLOGY',
    label: 'Công nghệ thông tin',
  },
  {
    value: 'BUSINESS',
    label: 'Kinh doanh',
  },
  {
    value: 'MARKETING',
    label: 'Marketing',
  },
  {
    value: 'FINANCE',
    label: 'Tài chính',
  },
  {
    value: 'DESIGN',
    label: 'Thiết kế',
  },
  {
    value: 'HUMAN_RESOURCES',
    label: 'Nhân sự',
  },
  {
    value: 'OTHER',
    label: 'Khác',
  },
]

const jobTypeOptions = [
  {
    value: 'FULL_TIME',
    label: 'Toàn thời gian',
  },
  {
    value: 'PART_TIME',
    label: 'Bán thời gian',
  },
  {
    value: 'INTERNSHIP',
    label: 'Thực tập',
  },
  {
    value: 'REMOTE',
    label: 'Làm từ xa',
  },
]

const salaryOptions = [
  {
    value: '',
    label: 'Tất cả mức lương',
    minSalary: '',
    maxSalary: '',
  },
  {
    value: 'under15',
    label: 'Dưới 15 triệu',
    minSalary: '',
    maxSalary: 15000000,
  },
  {
    value: '15-25',
    label: '15 - 25 triệu',
    minSalary: 15000000,
    maxSalary: 25000000,
  },
  {
    value: '25-40',
    label: '25 - 40 triệu',
    minSalary: 25000000,
    maxSalary: 40000000,
  },
  {
    value: 'over40',
    label: 'Trên 40 triệu',
    minSalary: 40000000,
    maxSalary: '',
  },
]

const legacyCategoryMap = {
  'Công nghệ thông tin': 'INFORMATION_TECHNOLOGY',
  'Kinh doanh': 'BUSINESS',
  Marketing: 'MARKETING',
  'Tài chính': 'FINANCE',
  'Thiết kế': 'DESIGN',
  'Nhân sự': 'HUMAN_RESOURCES',
  Khác: 'OTHER',
}

function normalizeCategory(value) {
  if (!value) return ''

  return legacyCategoryMap[value] || value
}

export default function Jobs() {
  const [params, setParams] =
    useSearchParams()

  const [keyword, setKeyword] =
    useState(
      params.get('keyword') ||
        params.get('q') ||
        '',
    )

  const [location, setLocation] =
    useState(
      params.get('location') || '',
    )

  const [jobs, setJobs] = useState([])
  const [loading, setLoading] =
    useState(true)
  const [error, setError] =
    useState('')

  const [pageInfo, setPageInfo] =
    useState({
      number: 0,
      totalPages: 0,
      totalElements: 0,
      first: true,
      last: true,
    })

  const category =
    normalizeCategory(
      params.get('category') || '',
    )

  const selectedJobTypes =
    params.getAll('type')

  const salary =
    params.get('salary') || ''

  const sort =
    params.get('sort') || 'newest'

  useEffect(() => {
    setKeyword(
      params.get('keyword') ||
        params.get('q') ||
        '',
    )

    setLocation(
      params.get('location') || '',
    )

    loadJobs()
  }, [params])

  async function loadJobs() {
    try {
      setLoading(true)
      setError('')

      const selectedSalary =
        salaryOptions.find(
          (item) =>
            item.value === salary,
        ) || salaryOptions[0]

      const data =
        await publicJobService.getJobs({
          keyword:
            params.get('keyword') ||
            params.get('q') ||
            '',

          location:
            params.get('location') ||
            '',

          category,

          jobTypes:
            selectedJobTypes,

          minSalary:
            selectedSalary.minSalary,

          maxSalary:
            selectedSalary.maxSalary,

          page: Number(
            params.get('page') || 0,
          ),

          size: 10,

          sortBy:
            sort === 'salary'
              ? 'maxSalary'
              : 'createdAt',

          sortDir: 'desc',
        })

      setJobs(
        Array.isArray(data?.content)
          ? data.content
          : [],
      )

      setPageInfo({
        number: data?.number ?? 0,
        totalPages:
          data?.totalPages ?? 0,
        totalElements:
          data?.totalElements ?? 0,
        first: data?.first ?? true,
        last: data?.last ?? true,
      })
    } catch (err) {
      setJobs([])

      setError(
        err?.response?.data?.message ||
          'Không thể tải danh sách việc làm. Vui lòng thử lại.',
      )
    } finally {
      setLoading(false)
    }
  }

  function handleSearch(event) {
    event.preventDefault()

    const next =
      new URLSearchParams(params)

    setOrDelete(
      next,
      'keyword',
      keyword.trim(),
    )

    next.delete('q')

    setOrDelete(
      next,
      'location',
      location.trim(),
    )

    next.set('page', '0')

    setParams(next)
  }

  function handleCategory(value) {
    const next =
      new URLSearchParams(params)

    setOrDelete(
      next,
      'category',
      value,
    )

    next.set('page', '0')

    setParams(next)
  }

  function handleJobType(value) {
    const next =
      new URLSearchParams(params)

    const current =
      next.getAll('type')

    next.delete('type')

    if (current.includes(value)) {
      current
        .filter(
          (item) => item !== value,
        )
        .forEach((item) =>
          next.append('type', item),
        )
    } else {
      ;[...current, value].forEach(
        (item) =>
          next.append('type', item),
      )
    }

    next.set('page', '0')

    setParams(next)
  }

  function handleSalary(value) {
    const next =
      new URLSearchParams(params)

    setOrDelete(
      next,
      'salary',
      value,
    )

    next.set('page', '0')

    setParams(next)
  }

  function handleSort(value) {
    const next =
      new URLSearchParams(params)

    setOrDelete(
      next,
      'sort',
      value === 'newest'
        ? ''
        : value,
    )

    next.set('page', '0')

    setParams(next)
  }

  function changePage(page) {
    const next =
      new URLSearchParams(params)

    next.set(
      'page',
      String(page),
    )

    setParams(next)

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  function reset() {
    setKeyword('')
    setLocation('')
    setParams({})
  }

  return (
    <div className="min-h-screen bg-[#f6f7f4] pb-20">
      <section className="border-b border-[#dde2d9] bg-[#eef1eb]">
        <div className="container-page py-12 sm:py-16">
          <div className="max-w-4xl">
            <p className="text-base font-semibold text-jade-700">
              Cơ hội nghề nghiệp
            </p>

            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-ink sm:text-[48px]">
              Tìm việc làm phù hợp với bạn
            </h1>

            <p className="mt-3 max-w-3xl text-lg leading-8 text-muted">
              Khám phá các cơ hội đang tuyển
              dụng và tìm vị trí phù hợp với
              mục tiêu nghề nghiệp của bạn.
            </p>
          </div>

          <form
            onSubmit={handleSearch}
            className="mt-9 grid gap-3 rounded-2xl border border-[#dce2d8] bg-white p-3.5 shadow-sm md:grid-cols-[minmax(0,1.5fr)_minmax(240px,.7fr)_160px]"
          >
            <label className="flex min-h-16 items-center gap-3 rounded-xl bg-[#f8f9f7] px-5">
              <Search
                size={20}
                className="shrink-0 text-jade-700"
              />

              <input
                className="w-full bg-transparent text-base outline-none placeholder:text-[#939b91]"
                value={keyword}
                onChange={(event) =>
                  setKeyword(
                    event.target.value,
                  )
                }
                placeholder="Vị trí, kỹ năng, công ty..."
              />
            </label>

            <label className="flex min-h-16 items-center gap-3 rounded-xl bg-[#f8f9f7] px-5">
              <MapPin
                size={20}
                className="shrink-0 text-jade-700"
              />

              <input
                className="w-full bg-transparent text-base outline-none placeholder:text-[#939b91]"
                value={location}
                onChange={(event) =>
                  setLocation(
                    event.target.value,
                  )
                }
                placeholder="Địa điểm"
              />
            </label>

            <button className="btn-primary min-h-16">
              Tìm kiếm
            </button>
          </form>
        </div>
      </section>

      <div className="container-page grid items-start gap-8 py-10 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="card h-fit p-6 lg:sticky lg:top-24">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-semibold text-ink">
              <SlidersHorizontal
                size={19}
              />

              Bộ lọc
            </div>

            <button
              type="button"
              onClick={reset}
              className="text-sm font-semibold text-jade-700 hover:text-jade-900"
            >
              Xóa tất cả
            </button>
          </div>

          <div className="mt-6 border-t border-[#e9ece6] pt-5">
            <label className="label">
              Ngành nghề
            </label>

            <select
              className="input"
              value={category}
              onChange={(event) =>
                handleCategory(
                  event.target.value,
                )
              }
            >
              {categoryOptions.map(
                (option) => (
                  <option
                    key={option.value}
                    value={option.value}
                  >
                    {option.label}
                  </option>
                ),
              )}
            </select>
          </div>

          <div className="mt-6 border-t border-[#e9ece6] pt-5">
            <label className="label">
              Hình thức làm việc
            </label>

            <div className="grid gap-3">
              {jobTypeOptions.map(
                (type) => (
                  <label
                    key={type.value}
                    className="flex cursor-pointer items-center gap-3 text-base text-[#60695d]"
                  >
                    <input
                      type="checkbox"
                      checked={selectedJobTypes.includes(
                        type.value,
                      )}
                      onChange={() =>
                        handleJobType(
                          type.value,
                        )
                      }
                      className="h-5 w-5"
                    />

                    {type.label}
                  </label>
                ),
              )}
            </div>
          </div>

          <div className="mt-6 border-t border-[#e9ece6] pt-5">
            <label className="label">
              Mức lương
            </label>

            <div className="grid gap-2">
              {salaryOptions.map(
                (option) => {
                  const active =
                    salary === option.value

                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() =>
                        handleSalary(
                          option.value,
                        )
                      }
                      className={`rounded-lg border px-4 py-3 text-left text-base transition ${
                        active
                          ? 'border-jade-400 bg-jade-50 font-semibold text-jade-800'
                          : 'border-transparent text-[#60695d] hover:bg-[#f5f7f3]'
                      }`}
                    >
                      {option.label}
                    </button>
                  )
                },
              )}
            </div>
          </div>
        </aside>

        <main>
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-semibold tracking-[-0.02em] text-ink">
                {loading
                  ? 'Đang tải việc làm...'
                  : `${pageInfo.totalElements} việc làm`}
              </h2>

              <p className="mt-1 text-base text-muted">
                Các vị trí đang được tuyển
                dụng trên Hirify.
              </p>
            </div>

            <select
              className="input w-full sm:w-56"
              value={sort}
              onChange={(event) =>
                handleSort(
                  event.target.value,
                )
              }
            >
              <option value="newest">
                Mới nhất
              </option>

              <option value="salary">
                Lương cao nhất
              </option>
            </select>
          </div>

          {error && (
            <div className="card p-8">
              <div className="flex items-start gap-4">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-red-50 text-red-600">
                  <Filter size={22} />
                </div>

                <div>
                  <p className="font-semibold text-ink">
                    Không thể tải việc làm
                  </p>

                  <p className="mt-1 text-base text-muted">
                    {error}
                  </p>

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
              {[1, 2, 3].map(
                (item) => (
                  <JobSkeleton
                    key={item}
                  />
                ),
              )}
            </div>
          )}

          {!loading &&
            !error &&
            jobs.length > 0 && (
              <>
                <div className="grid gap-5">
                  {jobs.map((job) => (
                    <JobCard
                      key={job.id}
                      job={job}
                    />
                  ))}
                </div>

                {pageInfo.totalPages >
                  1 && (
                  <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      disabled={
                        pageInfo.first
                      }
                      onClick={() =>
                        changePage(
                          pageInfo.number -
                            1,
                        )
                      }
                      className="btn-secondary px-4 py-3"
                    >
                      <ChevronLeft
                        size={18}
                      />
                      Trước
                    </button>

                    {Array.from(
                      {
                        length:
                          pageInfo.totalPages,
                      },
                      (_, index) =>
                        index,
                    ).map(
                      (pageNumber) => (
                        <button
                          key={pageNumber}
                          type="button"
                          onClick={() =>
                            changePage(
                              pageNumber,
                            )
                          }
                          className={`grid h-12 min-w-12 place-items-center rounded-lg border px-3 font-semibold ${
                            pageInfo.number ===
                            pageNumber
                              ? 'border-jade-700 bg-jade-700 text-white'
                              : 'border-[#d8ddd4] bg-white text-[#50584d] hover:bg-jade-50'
                          }`}
                        >
                          {pageNumber +
                            1}
                        </button>
                      ),
                    )}

                    <button
                      type="button"
                      disabled={
                        pageInfo.last
                      }
                      onClick={() =>
                        changePage(
                          pageInfo.number +
                            1,
                        )
                      }
                      className="btn-secondary px-4 py-3"
                    >
                      Sau
                      <ChevronRight
                        size={18}
                      />
                    </button>
                  </div>
                )}
              </>
            )}

          {!loading &&
            !error &&
            jobs.length === 0 && (
              <div className="card py-20 text-center">
                <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-jade-50 text-jade-600">
                  <Search size={29} />
                </div>

                <h3 className="mt-5 text-xl font-semibold text-ink">
                  Chưa có việc làm phù hợp
                </h3>

                <p className="mx-auto mt-2 max-w-md text-base text-muted">
                  Thử thay đổi từ khóa, địa
                  điểm, ngành nghề, hình thức
                  làm việc hoặc mức lương.
                </p>

                <button
                  type="button"
                  onClick={reset}
                  className="btn-secondary mt-6"
                >
                  <X size={16} />
                  Xóa bộ lọc
                </button>
              </div>
            )}
        </main>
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

function setOrDelete(
  params,
  key,
  value,
) {
  if (value) {
    params.set(key, value)
  } else {
    params.delete(key)
  }
}