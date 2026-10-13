import {
  Edit3,
  Eye,
  MapPin,
  Plus,
  Search,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import PageHeader from '../../components/PageHeader'
import companyService from '../../services/companyService'
import jobService from '../../services/jobService'

const statusLabels = {
  PUBLISHED: 'Đang mở',
  CLOSED: 'Đã đóng',
  DRAFT: 'Nháp',
}

const statusClasses = {
  PUBLISHED: 'bg-emerald-50 text-emerald-700',
  CLOSED: 'bg-slate-100 text-slate-600',
  DRAFT: 'bg-amber-50 text-amber-700',
}

function getErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    'Đã xảy ra lỗi. Vui lòng thử lại.'
  )
}

function formatSalary(minSalary, maxSalary) {
  const format = (value) =>
    Number(value).toLocaleString('vi-VN')

  if (minSalary && maxSalary) {
    return `${format(minSalary)} - ${format(maxSalary)}`
  }

  if (minSalary) {
    return `Từ ${format(minSalary)}`
  }

  if (maxSalary) {
    return `Đến ${format(maxSalary)}`
  }

  return 'Thỏa thuận'
}

export default function RecruiterJobs() {
  const [company, setCompany] = useState(null)
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState('ALL')
  const [processingId, setProcessingId] = useState(null)

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      setError('')

      const companies =
        await companyService.getMyCompanies()

      const currentCompanyId =
        companyService.getCurrentCompanyId()

      const selectedCompany =
        companies.find(
          (item) =>
            item.companyId === currentCompanyId,
        ) || null

      if (!selectedCompany) {
        setCompany(null)
        setJobs([])
        return
      }

      setCompany(selectedCompany)

      const page =
        await jobService.getCompanyJobs(
          selectedCompany.companyId,
        )

      setJobs(page?.content || [])
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  async function toggleJob(job) {
    if (!company) return

    try {
      setProcessingId(job.id)
      setError('')

      const updated =
        job.status === 'PUBLISHED'
          ? await jobService.closeJob(
              company.companyId,
              job.id,
            )
          : await jobService.publishJob(
              company.companyId,
              job.id,
            )

      setJobs((current) =>
        current.map((item) =>
          item.id === updated.id
            ? updated
            : item,
        ),
      )
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setProcessingId(null)
    }
  }

  const filteredJobs = useMemo(() => {
    const normalizedKeyword =
      keyword.trim().toLowerCase()

    return jobs.filter((job) => {
      const matchesKeyword =
        !normalizedKeyword ||
        job.title
          ?.toLowerCase()
          .includes(normalizedKeyword) ||
        job.location
          ?.toLowerCase()
          .includes(normalizedKeyword)

      const matchesStatus =
        status === 'ALL' ||
        job.status === status

      return matchesKeyword && matchesStatus
    })
  }, [jobs, keyword, status])

  if (loading) {
    return (
      <div className="card p-8 text-muted">
        Đang tải tin tuyển dụng...
      </div>
    )
  }

  if (!company) {
    return (
      <div>
        <PageHeader
          eyebrow="Quản lý tuyển dụng"
          title="Tin tuyển dụng"
          description="Quản lý các tin tuyển dụng theo từng công ty."
        />

        <div className="card p-10 text-center">
          <h2 className="text-2xl font-semibold">
            Chưa chọn công ty
          </h2>

          <p className="mx-auto mt-2 max-w-xl text-muted">
            Bạn cần chọn một công ty trước khi
            quản lý tin tuyển dụng.
          </p>

          <Link
            viewTransition
            to="/recruiter/company"
            className="btn-primary mt-6"
          >
            Chọn công ty
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        eyebrow="Quản lý tuyển dụng"
        title="Tin tuyển dụng"
        description={`Đang quản lý tin tuyển dụng của ${company.name}.`}
        action={
          <Link
            viewTransition
            to="/recruiter/jobs/new"
            className="btn-primary"
          >
            <Plus size={17} />
            Đăng tin mới
          </Link>
        }
      />

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-red-700">
          {error}
        </div>
      )}

      <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-jade-200 bg-jade-50 px-5 py-4">
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-white font-semibold text-jade-800">
          {company.name?.charAt(0).toUpperCase()}
        </div>

        <div>
          <p className="font-semibold text-ink">
            {company.name}
          </p>

          <p className="text-sm text-muted">
            {company.role === 'MAIN_HR'
              ? 'Main HR'
              : 'HR'}
          </p>
        </div>

        <Link
          viewTransition
          to="/recruiter/company"
          className="ml-auto text-sm font-semibold text-jade-800 hover:underline"
        >
          Đổi công ty
        </Link>
      </div>

      <div className="card p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={17}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              className="input pl-11"
              value={keyword}
              onChange={(event) =>
                setKeyword(event.target.value)
              }
              placeholder="Tìm theo vị trí hoặc địa điểm..."
            />
          </div>

          <select
            className="input sm:w-52"
            value={status}
            onChange={(event) =>
              setStatus(event.target.value)
            }
          >
            <option value="ALL">
              Tất cả trạng thái
            </option>

            <option value="PUBLISHED">
              Đang mở
            </option>

            <option value="CLOSED">
              Đã đóng
            </option>

            <option value="DRAFT">
              Nháp
            </option>
          </select>
        </div>
      </div>

      {filteredJobs.length === 0 ? (
        <div className="card mt-5 p-10 text-center">
          <p className="text-xl font-semibold">
            Chưa có tin tuyển dụng
          </p>

          <p className="mt-2 text-muted">
            Tạo tin tuyển dụng đầu tiên cho{' '}
            {company.name}.
          </p>

          <Link
            viewTransition
            to="/recruiter/jobs/new"
            className="btn-primary mt-6"
          >
            <Plus size={17} />
            Đăng tin mới
          </Link>
        </div>
      ) : (
        <div className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-base">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">
                    Vị trí
                  </th>

                  <th className="px-5 py-3 font-semibold">
                    Trạng thái
                  </th>

                  <th className="px-5 py-3 font-semibold">
                    Mức lương
                  </th>

                  <th className="px-5 py-3 font-semibold">
                    Hạn nộp
                  </th>

                  <th className="px-5 py-3 font-semibold">
                    Thao tác
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredJobs.map((job) => (
                  <tr
                    key={job.id}
                    className="border-t border-slate-100"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-ink">
                        {job.title}
                      </p>

                      <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                        <MapPin size={14} />
                        {job.location ||
                          'Chưa cập nhật'}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-sm font-semibold ${
                          statusClasses[
                            job.status
                          ] ||
                          'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {statusLabels[
                          job.status
                        ] || job.status}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {formatSalary(
                        job.minSalary,
                        job.maxSalary,
                      )}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {job.deadline ||
                        'Không giới hạn'}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1">
                        <Link
                          viewTransition
                          to={`/jobs/${job.id}`}
                          title="Xem tin"
                          className="grid h-10 w-10 place-items-center rounded-lg text-slate-500 hover:bg-jade-100 hover:text-jade-800"
                        >
                          <Eye size={17} />
                        </Link>

                        <Link
                          viewTransition
                          to={`/recruiter/jobs/${job.id}/edit`}
                          title="Chỉnh sửa"
                          className="grid h-10 w-10 place-items-center rounded-lg text-slate-500 hover:bg-jade-100 hover:text-jade-800"
                        >
                          <Edit3 size={17} />
                        </Link>

                        <button
                          type="button"
                          disabled={
                            processingId === job.id
                          }
                          onClick={() =>
                            toggleJob(job)
                          }
                          title={
                            job.status ===
                            'PUBLISHED'
                              ? 'Đóng tin'
                              : 'Mở tin'
                          }
                          className="grid h-10 w-10 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-50"
                        >
                          {job.status ===
                          'PUBLISHED' ? (
                            <ToggleRight
                              size={20}
                            />
                          ) : (
                            <ToggleLeft
                              size={20}
                            />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}