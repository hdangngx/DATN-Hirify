import {
  ArrowRight,
  Building2,
  ExternalLink,
  MapPin,
  UsersRound,
} from 'lucide-react'
import {
  useEffect,
  useState,
} from 'react'
import {
  Link,
  useParams,
} from 'react-router'
import JobCard from '../../components/JobCard'
import publicService from '../../services/publicService'

export default function CompanyDetail() {
  const { id } = useParams()

  const [company, setCompany] =
    useState(null)

  const [jobs, setJobs] =
    useState([])

  const [loading, setLoading] =
    useState(true)

  const [error, setError] =
    useState('')

  useEffect(() => {
    loadData()
  }, [id])

  async function loadData() {
    try {
      setLoading(true)
      setError('')

      const companyId =
        Number(id)

      if (
        !Number.isFinite(companyId)
      ) {
        setError(
          'Mã công ty không hợp lệ.',
        )
        return
      }

      const [
        companyData,
        jobsData,
      ] = await Promise.all([
        publicService
          .getCompanyById(
            companyId,
          ),

        publicService
          .getCompanyJobs(
            companyId,
            0,
            20,
          ),
      ])

      setCompany(companyData)

      setJobs(
        Array.isArray(
          jobsData?.content,
        )
          ? jobsData.content
          : [],
      )
    } catch (err) {
      setCompany(null)
      setJobs([])

      setError(
        err?.response?.data?.message ||
          'Không thể tải thông tin công ty.',
      )
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="container-page py-16">
        <div className="card p-8 text-muted">
          Đang tải thông tin công ty...
        </div>
      </div>
    )
  }

  if (
    error ||
    !company
  ) {
    return (
      <div className="container-page py-16">
        <div className="card p-10 text-center">
          <Building2
            size={36}
            className="mx-auto text-jade-700"
          />

          <h1 className="mt-4 text-2xl font-semibold">
            Không thể tải công ty
          </h1>

          <p className="mt-2 text-muted">
            {error ||
              'Không tìm thấy công ty này.'}
          </p>

          <Link
            viewTransition
            to="/companies"
            className="btn-secondary mt-6"
          >
            Quay lại danh sách công ty
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-canvas pb-20">
      <section className="border-b border-[#d7ded1] bg-[#eef1eb]">
        <div className="container-page py-12 sm:py-14">
          <div className="flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-5">
              {company.logoUrl ? (
                <img
                  src={company.logoUrl}
                  alt={company.name}
                  className="h-20 w-20 shrink-0 rounded-2xl border border-[#d4dbcf] bg-white object-cover shadow-sm"
                />
              ) : (
                <div className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl border border-[#d4dbcf] bg-white text-3xl font-semibold text-jade-700 shadow-sm">
                  {company.name
                    ?.charAt(0)
                    .toUpperCase() ||
                    'C'}
                </div>
              )}

              <div>
                <div className="flex items-center gap-2 text-base font-semibold text-jade-700">
                  <Building2
                    size={18}
                  />
                  Hồ sơ doanh nghiệp
                </div>

                <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-ink sm:text-4xl">
                  {company.name}
                </h1>

                <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3 text-base text-muted">
                  <span className="inline-flex items-center gap-2">
                    <MapPin
                      size={17}
                    />

                    {company.address ||
                      'Chưa cập nhật địa chỉ'}
                  </span>

                  <span className="inline-flex items-center gap-2">
                    <UsersRound
                      size={17}
                    />

                    {company.companySize ||
                      'Chưa cập nhật quy mô'}
                  </span>
                </div>
              </div>
            </div>

            {company.website && (
              <a
                href={
                  normalizeUrl(
                    company.website,
                  )
                }
                target="_blank"
                rel="noreferrer"
                className="btn-primary"
              >
                Website
                <ExternalLink
                  size={16}
                />
              </a>
            )}
          </div>
        </div>
      </section>

      <div className="container-page grid gap-8 py-10 lg:grid-cols-[minmax(0,1fr)_340px] xl:gap-10">
        <main className="space-y-9">
          <section className="card p-6 sm:p-8">
            <h2 className="text-2xl font-semibold text-ink">
              Về công ty
            </h2>

            {company.description ? (
              <p className="mt-4 max-w-4xl whitespace-pre-line text-lg leading-8 text-[#5f665c]">
                {company.description}
              </p>
            ) : (
              <p className="mt-4 text-base text-muted">
                Công ty chưa cập nhật phần
                giới thiệu.
              </p>
            )}
          </section>

          <section>
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-semibold text-ink">
                  Việc làm đang tuyển
                </h2>

                <p className="mt-1 text-base text-muted">
                  {company.openJobs ?? 0}{' '}
                  vị trí đang mở tại{' '}
                  {company.name}.
                </p>
              </div>

              <Link
                viewTransition
                to="/jobs"
                className="text-base font-semibold text-jade-700"
              >
                Xem tất cả
                <ArrowRight
                  className="ml-1 inline"
                  size={17}
                />
              </Link>
            </div>

            <div className="grid gap-5">
              {jobs.length > 0 ? (
                jobs.map((job) => (
                  <JobCard
                    key={job.id}
                    job={job}
                  />
                ))
              ) : (
                <div className="card p-8 text-base text-muted">
                  Công ty hiện chưa có vị trí
                  đang tuyển.
                </div>
              )}
            </div>
          </section>
        </main>

        <aside className="card h-fit p-6 lg:sticky lg:top-28">
          <h3 className="text-xl font-semibold text-ink">
            Thông tin doanh nghiệp
          </h3>

          <div className="mt-5 divide-y divide-[#e7eae4]">
            <Meta
              label="Quy mô"
              value={
                company.companySize ||
                'Chưa cập nhật'
              }
            />

            <Meta
              label="Trụ sở"
              value={
                company.address ||
                'Chưa cập nhật'
              }
            />

            <Meta
              label="Đang tuyển"
              value={`${company.openJobs ?? 0} vị trí`}
            />

            {company.website && (
              <Meta
                label="Website"
                value={
                  company.website
                }
              />
            )}
          </div>

          <Link
            viewTransition
            to="/jobs"
            className="btn-secondary mt-6 w-full"
          >
            Xem mọi việc làm
          </Link>
        </aside>
      </div>
    </div>
  )
}

function Meta({
  label,
  value,
}) {
  return (
    <div className="py-4">
      <p className="text-sm font-medium text-muted">
        {label}
      </p>

      <p className="mt-1 break-words text-base font-semibold text-ink">
        {value}
      </p>
    </div>
  )
}

function normalizeUrl(value) {
  if (!value) return '#'

  if (
    value.startsWith(
      'http://',
    ) ||
    value.startsWith(
      'https://',
    )
  ) {
    return value
  }

  return `https://${value}`
}