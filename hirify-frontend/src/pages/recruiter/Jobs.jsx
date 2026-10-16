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
  const format = (value) => Number(value).toLocaleString('vi-VN')
  if (minSalary && maxSalary) {
    return `${format(minSalary)} - ${format(maxSalary)} VNĐ`
  }
  if (minSalary) {
    return `Từ ${format(minSalary)} VNĐ`
  }
  if (maxSalary) {
    return `Đến ${format(maxSalary)} VNĐ`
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
      const companies = await companyService.getMyCompanies()
      const currentCompanyId = companyService.getCurrentCompanyId()
      const selectedCompany =
        companies.find((item) => item.companyId === currentCompanyId) || null

      if (!selectedCompany) {
        setCompany(null)
        setJobs([])
        return
      }
      setCompany(selectedCompany)
      const page = await jobService.getCompanyJobs(selectedCompany.companyId)
      setJobs(page?.content || Array.isArray(page) ? page : [])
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
          ? await jobService.closeJob(company.companyId, job.id)
          : await jobService.publishJob(company.companyId, job.id)

      setJobs((current) =>
        current.map((item) => (item.id === updated.id ? updated : item))
      )
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setProcessingId(null)
    }
  }

  const filteredJobs = useMemo(() => {
    const normalizedKeyword = keyword.trim().toLowerCase()
    return jobs.filter((job) => {
      const matchesKeyword =
        !normalizedKeyword ||
        job.title?.toLowerCase().includes(normalizedKeyword) ||
        job.location?.toLowerCase().includes(normalizedKeyword)
      const matchesStatus = status === 'ALL' || job.status === status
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
          <h2 className="text-2xl font-semibold">Chưa chọn công ty</h2>
          <p className="mx-auto mt-2 max-w-xl text-muted">
            Bạn cần chọn một công ty trước khi quản lý tin tuyển dụng.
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
    <div className="space-y-6">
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
        <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-red-700">
          {error}
        </div>
      )}

      {/* Khối hiển thị thông tin công ty đang chọn */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-jade-200 bg-jade-50 px-5 py-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-white font-semibold text-jade-800 border border-jade-100">
            {company.name?.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-ink truncate">{company.name}</p>
            <p className="text-xs text-muted">
              {company.role === 'MAIN_HR' ? 'Main HR' : 'HR'}
            </p>
          </div>
        </div>
        <Link
          viewTransition
          to="/recruiter/company"
          className="shrink-0 text-sm font-semibold text-jade-800 hover:underline"
        >
          Đổi công ty
        </Link>
      </div>

      {/* Thanh bộ lọc tìm kiếm & trạng thái */}
      <div className="card p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={17}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              className="input pl-10 w-full"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm vị trí hoặc địa điểm..."
            />
          </div>
          <select
            className="input sm:w-52"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="PUBLISHED">Đang mở</option>
            <option value="CLOSED">Đã đóng</option>
            <option value="DRAFT">Nháp</option>
          </select>
        </div>
      </div>

      {/* Danh sách Tin Tuyển Dụng */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-left text-base">
            <thead className="bg-slate-50 text-sm font-semibold text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Vị trí tuyển dụng</th>
                <th className="px-5 py-3">Mức lương</th>
                <th className="px-5 py-3">Địa điểm</th>
                <th className="px-5 py-3">Trạng thái</th>
                <th className="px-5 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredJobs.length > 0 ? (
                filteredJobs.map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-5 py-4">
                      <p className="font-bold text-slate-900">{job.title}</p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        Hạn nộp: {job.deadline || 'Không giới hạn'}
                      </p>
                    </td>
                    <td className="px-5 py-4 font-semibold text-emerald-600 text-sm">
                      {formatSalary(job.minSalary, job.maxSalary)}
                    </td>
                    <td className="px-5 py-4 text-slate-600 text-sm">
                      <div className="flex items-center gap-1.5">
                        <MapPin size={15} className="text-slate-400" />
                        <span>{job.location || 'Toàn quốc'}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                          statusClasses[job.status] || 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {statusLabels[job.status] || job.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          to={`/jobs/${job.id}`}
                          className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                          title="Xem chi tiết"
                        >
                          <Eye size={16} />
                        </Link>
                        <Link
                          to={`/recruiter/jobs/${job.id}/edit`}
                          className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                          title="Chỉnh sửa"
                        >
                          <Edit3 size={16} />
                        </Link>
                        <button
                          onClick={() => toggleJob(job)}
                          disabled={processingId === job.id}
                          className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                          title={job.status === 'PUBLISHED' ? 'Đóng tin' : 'Mở tin'}
                        >
                          {job.status === 'PUBLISHED' ? (
                            <ToggleRight size={20} className="text-emerald-600" />
                          ) : (
                            <ToggleLeft size={20} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="py-12 text-center text-slate-500">
                    Chưa có tin tuyển dụng nào phù hợp.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}