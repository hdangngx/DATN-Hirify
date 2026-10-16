import {
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  MapPin,
  Search,
  Sparkles,
} from 'lucide-react'
import {
  useEffect,
  useState,
} from 'react'
import {
  Link,
  useNavigate,
} from 'react-router'
import JobCard from '../../components/JobCard'
import publicJobService from '../../services/publicJobService'
import publicService from '../../services/publicService'

const categoryOptions = [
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

const emptyStats = {
  openJobs: 0,
  companies: 0,
  candidates: 0,
  categoryCounts: {},
}

export default function Home() {
  const navigate = useNavigate()

  const [keyword, setKeyword] =
    useState('')

  const [location, setLocation] =
    useState('')

  const [jobs, setJobs] =
    useState([])

  const [companies, setCompanies] =
    useState([])

  const [stats, setStats] =
    useState(emptyStats)

  const [loading, setLoading] =
    useState(true)

  useEffect(() => {
    loadHomeData()
  }, [])

  async function loadHomeData() {
    try {
      setLoading(true)

      const [
        jobsResult,
        companiesResult,
        statsResult,
      ] = await Promise.allSettled([
        publicJobService.getJobs({
          page: 0,
          size: 4,
          sortBy: 'createdAt',
          sortDir: 'desc',
        }),

        publicService.getCompanies(),

        publicService.getHomeStats(),
      ])

      if (
        jobsResult.status ===
        'fulfilled'
      ) {
        setJobs(
          Array.isArray(
            jobsResult.value?.content,
          )
            ? jobsResult.value.content
            : [],
        )
      }

      if (
        companiesResult.status ===
        'fulfilled'
      ) {
        setCompanies(
          Array.isArray(
            companiesResult.value,
          )
            ? companiesResult.value
                .sort(
                  (a, b) =>
                    (b.openJobs ?? 0) -
                    (a.openJobs ?? 0),
                )
                .slice(0, 4)
            : [],
        )
      }

      if (
        statsResult.status ===
        'fulfilled'
      ) {
        setStats(
          statsResult.value ||
            emptyStats,
        )
      }
    } finally {
      setLoading(false)
    }
  }

  function submit(event) {
    event.preventDefault()

    const query =
      new URLSearchParams()

    if (keyword.trim()) {
      query.set(
        'keyword',
        keyword.trim(),
      )
    }

    if (location.trim()) {
      query.set(
        'location',
        location.trim(),
      )
    }

    const queryString =
      query.toString()

    navigate(
      queryString
        ? `/jobs?${queryString}`
        : '/jobs',
      {
        viewTransition: true,
      },
    )
  }

  return (
    <>
      <section className="overflow-hidden bg-[#eef1eb]">
        <div className="container-page py-14 sm:py-18 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.12fr)_minmax(420px,.88fr)] lg:gap-14 xl:gap-20">

            <div>
              <p className="mb-4 text-base font-semibold text-jade-700">
                Nền tảng tuyển dụng dành cho
                thị trường Việt Nam
              </p>

              <h1 className="max-w-3xl text-[42px] font-semibold leading-[1.1] tracking-[-0.045em] text-ink sm:text-[52px] lg:text-[60px]">
                Tìm công việc phù hợp.
                <br className="hidden sm:block" />
                {' '}
                Xây sự nghiệp lâu dài.
              </h1>

              <p className="mt-6 max-w-2xl text-base leading-7 text-[#5b6558]">
                Khám phá cơ hội từ những
                doanh nghiệp uy tín, quản lý
                hồ sơ tập trung và nhận gợi ý
                việc làm dựa trên năng lực
                của bạn.
              </p>

              <form
                onSubmit={submit}
                className="mt-8 grid gap-3 rounded-xl border border-[#dce2d8] bg-white p-3 shadow-[0_12px_35px_rgba(40,50,38,0.07)] md:grid-cols-[minmax(0,1.5fr)_minmax(210px,.55fr)_auto]"
              >
                <label className="flex min-h-14 items-center gap-3 rounded-lg bg-[#f8f9f7] px-4">
                  <Search
                    size={18}
                    className="shrink-0 text-jade-700"
                  />

                  <input
                    value={keyword}
                    onChange={(event) =>
                      setKeyword(
                        event.target.value,
                      )
                    }
                    className="w-full bg-transparent text-base outline-none placeholder:text-[#929b90]"
                    placeholder="Vị trí, kỹ năng hoặc công ty"
                  />
                </label>

                <label className="flex min-h-14 items-center gap-3 rounded-lg bg-[#f8f9f7] px-4">
                  <MapPin
                    size={18}
                    className="shrink-0 text-jade-700"
                  />

                  <input
                    value={location}
                    onChange={(event) =>
                      setLocation(
                        event.target.value,
                      )
                    }
                    className="w-full bg-transparent text-base outline-none placeholder:text-[#929b90]"
                    placeholder="Địa điểm"
                  />
                </label>

                <button className="btn-primary min-h-14 px-6">
                  Tìm việc
                  <ArrowRight size={16} />
                </button>
              </form>

              <div className="mt-7 flex flex-wrap gap-x-8 gap-y-4 text-base text-[#596257]">
                <span>
                  <strong className="font-semibold text-ink">
                    {formatNumber(
                      stats.openJobs,
                    )}
                  </strong>
                  {' '}
                  việc làm đang mở
                </span>

                <span>
                  <strong className="font-semibold text-ink">
                    {formatNumber(
                      stats.companies,
                    )}
                  </strong>
                  {' '}
                  doanh nghiệp
                </span>

                <span>
                  <strong className="font-semibold text-ink">
                    {formatNumber(
                      stats.candidates,
                    )}
                  </strong>
                  {' '}
                  hồ sơ ứng viên
                </span>
              </div>
            </div>

            <div className="surface p-6 sm:p-7">
              <div className="flex items-center justify-between gap-4 border-b border-[#e8ebe5] pb-5">
                <div>
                  <p className="text-base font-medium text-jade-700">
                    Cơ hội mới nhất
                  </p>

                  <h2 className="mt-1 text-xl font-semibold text-ink">
                    Việc làm vừa đăng
                  </h2>
                </div>

                <BriefcaseBusiness
                  size={22}
                  className="text-jade-700"
                />
              </div>

              <div className="divide-y divide-[#edf0eb]">
                {jobs
                  .slice(0, 3)
                  .map((job) => {
                    const company =
                      job.company

                    return (
                      <Link
                        viewTransition
                        key={job.id}
                        to={`/jobs/${job.id}`}
                        className="group flex items-center gap-4 py-5"
                      >
                        {company?.logoUrl ? (
                          <img
                            src={
                              company.logoUrl
                            }
                            alt={
                              company.name
                            }
                            className="h-12 w-12 shrink-0 rounded-lg border border-[#dde2d9] object-cover"
                          />
                        ) : (
                          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-jade-100 text-base font-semibold text-jade-800">
                            {company?.name
                              ?.charAt(0)
                              .toUpperCase() ||
                              'C'}
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-base font-semibold text-ink group-hover:text-jade-700">
                            {job.title}
                          </p>

                          <p className="mt-1 truncate text-base text-muted">
                            {company?.name ||
                              'Chưa cập nhật'}
                            {' · '}
                            {job.location ||
                              'Chưa cập nhật'}
                          </p>
                        </div>

                        <span className="text-base font-semibold text-jade-700">
                          →
                        </span>
                      </Link>
                    )
                  })}

                {!loading &&
                  jobs.length === 0 && (
                    <p className="py-6 text-base text-muted">
                      Hiện chưa có việc làm
                      đang tuyển.
                    </p>
                  )}
              </div>

              <Link
                viewTransition
                to="/jobs"
                className="mt-2 inline-flex items-center gap-2 text-base font-semibold text-jade-700 hover:text-jade-800"
              >
                Xem tất cả việc làm
                <ArrowRight
                  size={15}
                />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white py-18 sm:py-20">
        <div className="container-page">
          <div className="max-w-2xl">
            <p className="text-base font-semibold text-jade-700">
              Ngành nghề nổi bật
            </p>

            <h2 className="section-title mt-2">
              Khám phá cơ hội theo lĩnh vực
            </h2>

            <p className="section-subtitle">
              Chọn lĩnh vực bạn quan tâm để
              xem các vị trí phù hợp đang
              được tuyển dụng.
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categoryOptions.map(
              (category) => (
                <Link
                  viewTransition
                  key={category.value}
                  to={`/jobs?category=${category.value}`}
                  className="card card-hover flex items-center justify-between gap-4 p-6"
                >
                  <div>
                    <h3 className="text-base font-semibold text-ink">
                      {category.label}
                    </h3>

                    <p className="mt-1 text-base text-muted">
                      {stats
                        .categoryCounts?.[
                          category.value
                        ] ?? 0}{' '}
                      vị trí đang tuyển
                    </p>
                  </div>

                  <span className="text-lg text-jade-700">
                    →
                  </span>
                </Link>
              ),
            )}
          </div>
        </div>
      </section>

      <section className="border-y border-[#e4e8e1] bg-[#f8f9f7] py-18 sm:py-20">
        <div className="container-page">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-base font-semibold text-jade-700">
                Việc làm mới
              </p>

              <h2 className="section-title mt-2">
                Cơ hội đáng chú ý
              </h2>

              <p className="section-subtitle">
                Các vị trí mới đang được
                tuyển dụng trên Hirify.
              </p>
            </div>

            <Link
              viewTransition
              to="/jobs"
              className="text-base font-semibold text-jade-700 hover:text-jade-800"
            >
              Xem tất cả →
            </Link>
          </div>

          <div className="mt-8 grid gap-5 lg:grid-cols-2">
            {jobs.map((job) => (
              <JobCard
                key={job.id}
                job={job}
              />
            ))}

            {!loading &&
              jobs.length === 0 && (
                <div className="card p-8 text-muted lg:col-span-2">
                  Hiện chưa có việc làm mới.
                </div>
              )}
          </div>
        </div>
      </section>

      <section className="bg-white py-18 sm:py-20">
        <div className="container-page grid gap-12 lg:grid-cols-[minmax(320px,.62fr)_minmax(0,1.38fr)] lg:items-start xl:gap-16">
          <div>
            <p className="text-base font-semibold text-jade-700">
              Doanh nghiệp nổi bật
            </p>

            <h2 className="section-title mt-2">
              Những nơi đang tìm kiếm nhân tài
            </h2>

            <p className="section-subtitle">
              Khám phá doanh nghiệp, môi
              trường làm việc và các vị trí
              đang mở.
            </p>

            <Link
              viewTransition
              to="/companies"
              className="btn-secondary mt-6"
            >
              Xem danh sách công ty
              <ArrowRight
                size={15}
              />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {companies.map(
              (company) => (
                <Link
                  viewTransition
                  key={company.id}
                  to={`/companies/${company.id}`}
                  className="card card-hover p-6"
                >
                  <div className="flex items-start gap-4">
                    {company.logoUrl ? (
                      <img
                        src={
                          company.logoUrl
                        }
                        alt={
                          company.name
                        }
                        className="h-12 w-12 shrink-0 rounded-lg border border-[#dde2d9] object-cover"
                      />
                    ) : (
                      <div className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-jade-100 text-base font-semibold text-jade-800">
                        {company.name
                          ?.charAt(0)
                          .toUpperCase() ||
                          'C'}
                      </div>
                    )}

                    <div className="min-w-0">
                      <h3 className="truncate text-base font-semibold text-ink">
                        {company.name}
                      </h3>

                      <p className="mt-1 truncate text-base text-muted">
                        {company.companySize ||
                          'Chưa cập nhật quy mô'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-4 border-t border-[#edf0eb] pt-4 text-base text-muted">
                    <span className="truncate">
                      {company.address ||
                        'Chưa cập nhật địa điểm'}
                    </span>

                    <span className="shrink-0 font-semibold text-jade-700">
                      {company.openJobs ??
                        0}{' '}
                      vị trí mở
                    </span>
                  </div>
                </Link>
              ),
            )}

            {!loading &&
              companies.length === 0 && (
                <div className="card p-8 text-muted sm:col-span-2">
                  Hiện chưa có doanh nghiệp.
                </div>
              )}
          </div>
        </div>
      </section>

      <section className="bg-[#eef1eb] py-18 sm:py-20">
        <div className="container-page">
          <div className="soft-surface grid gap-8 p-7 sm:p-9 lg:grid-cols-[1.15fr_.85fr] lg:items-center lg:p-10">
            <div>
              <div className="flex items-center gap-2 text-base font-semibold text-jade-700">
                <Sparkles size={17} />
                Gợi ý việc làm thông minh
              </div>

              <h2 className="mt-3 max-w-2xl text-3xl font-semibold tracking-[-0.03em] text-ink">
                AI hỗ trợ ở những bước thực
                sự cần thiết.
              </h2>

              <p className="mt-4 max-w-2xl text-base leading-7 text-muted">
                Hirify phân tích hồ sơ để đề
                xuất vị trí phù hợp, giải
                thích mức độ tương thích và
                hỗ trợ bạn chuẩn bị tốt hơn
                trước khi ứng tuyển.
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  viewTransition
                  to="/candidate/recommendations"
                  className="btn-primary"
                >
                  Xem việc làm gợi ý
                </Link>

                <Link
                  viewTransition
                  to="/candidate/ai"
                  className="btn-secondary"
                >
                  Mở trợ lý nghề nghiệp
                </Link>
              </div>
            </div>

            <div className="rounded-xl border border-[#d7ded1] bg-white p-6">
              <h3 className="text-base font-semibold text-ink">
                Một hồ sơ tốt cần gì?
              </h3>

              <div className="mt-4 space-y-3">
                <Reason text="Thông tin nghề nghiệp rõ ràng và nhất quán" />
                <Reason text="Kỹ năng khớp với yêu cầu vị trí" />
                <Reason text="Dự án thể hiện kết quả cụ thể" />
                <Reason text="CV dễ đọc và đúng trọng tâm" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#293028] py-12 text-white">
        <div className="container-page flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-base font-medium text-jade-300">
              Dành cho nhà tuyển dụng
            </p>

            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.025em]">
              Đăng tin và quản lý ứng viên
              trên cùng một nền tảng.
            </h2>
          </div>

          <Link
            viewTransition
            to="/login?role=recruiter"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-jade-400 px-5 py-3 text-base font-semibold text-[#20241f] hover:bg-jade-300"
          >
            Bắt đầu tuyển dụng
            <ArrowRight
              size={16}
            />
          </Link>
        </div>
      </section>
    </>
  )
}

function Reason({
  text,
}) {
  return (
    <div className="flex items-start gap-3 text-base text-[#596257]">
      <CheckCircle2
        size={17}
        className="mt-0.5 shrink-0 text-jade-700"
      />

      <span>{text}</span>
    </div>
  )
}

function formatNumber(value) {
  return Number(
    value || 0,
  ).toLocaleString('vi-VN')
}