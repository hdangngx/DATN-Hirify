import { FileText, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
import applicationApi from '../../services/applicationApi'
import { openResumePdf } from '../../services/resumeFileService'

export default function CandidateApplications() {
  const [applications, setApplications] = useState([])
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    loadApplications()
  }, [])

  async function loadApplications() {
    try {
      setLoading(true)
      setError('')
      const data = await applicationApi.getMyApplications(0, 100)
      setApplications(Array.isArray(data?.content) ? data.content : Array.isArray(data) ? data : [])
    } catch (err) {
      setApplications([])
      setError(err?.response?.data?.message || 'Không thể tải hồ sơ đã ứng tuyển.')
    } finally {
      setLoading(false)
    }
  }

  const rows = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    return applications.filter((app) => {
      const matchesKeyword =
        !q ||
        app.jobTitle?.toLowerCase().includes(q) ||
        app.companyName?.toLowerCase().includes(q)
      const matchesStatus = !status || app.status === status
      return matchesKeyword && matchesStatus
    })
  }, [applications, keyword, status])

  const handleOpenResume = async (resumeUrl) => {
    if (!resumeUrl) return
    try {
      await openResumePdf(resumeUrl)
    } catch (err) {
      alert(err?.message || 'Không thể mở CV.')
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Theo dõi hồ sơ"
        title="Việc làm đã ứng tuyển"
        description="Danh sách này được lấy trực tiếp từ dữ liệu ứng tuyển của tài khoản."
      />

      <div className="card p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-10"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm theo vị trí hoặc công ty..."
            />
          </div>
          <select className="input sm:w-52" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Tất cả trạng thái</option>
            <option value="PENDING">Chờ xử lý</option>
            <option value="REVIEWING">Đang xem xét</option>
            <option value="INTERVIEW">Phỏng vấn</option>
            <option value="ACCEPTED">Đã nhận</option>
            <option value="REJECTED">Từ chối</option>
          </select>
        </div>
      </div>

      {error && <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</div>}
      {loading && <div className="card mt-5 p-8 text-muted">Đang tải hồ sơ...</div>}

      {!loading && !error && (
        <div className="mt-5 space-y-4">
          {rows.map((app) => (
            <article key={app.id} className="card card-hover p-5">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <div className="grid h-12 w-12 place-items-center rounded-xl bg-jade-50 text-jade-700">
                  <FileText size={21} />
                </div>
                <div className="min-w-0 flex-1">
                  <Link viewTransition to={`/jobs/${app.jobId}`} className="text-lg font-semibold hover:text-jade-700">
                    {app.jobTitle}
                  </Link>
                  <p className="mt-1 text-base text-slate-500">
                    {app.companyName} • Nộp ngày {formatDate(app.appliedAt)}
                  </p>
                  {app.resumeUrl && (
                    <button
                      type="button"
                      onClick={() => handleOpenResume(app.resumeUrl)}
                      className="mt-2 inline-block text-sm font-semibold text-jade-700 hover:underline"
                    >
                      Xem CV đã nộp
                    </button>
                  )}
                </div>
                <StatusBadge status={app.status} />
              </div>
            </article>
          ))}

          {rows.length === 0 && (
            <div className="card p-10 text-center text-muted">
              Chưa có hồ sơ ứng tuyển phù hợp.
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('vi-VN')
}