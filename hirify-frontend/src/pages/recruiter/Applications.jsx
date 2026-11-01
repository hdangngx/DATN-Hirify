import { FileText, Search, Sparkles, X, Award, MapPin, Mail, Phone } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import { useCompany } from '../../context/CompanyContext'
import applicationApi from '../../services/applicationApi'
import { openResumePdf } from '../../services/resumeFileService'
import api from '../../services/api'

const statuses = [
  { value: 'PENDING', label: 'Chờ xử lý' },
  { value: 'REVIEWING', label: 'Đang xem xét' },
  { value: 'INTERVIEW', label: 'Phỏng vấn' },
  { value: 'ACCEPTED', label: 'Đã nhận' },
  { value: 'REJECTED', label: 'Từ chối' },
]

const statusColors = {
  PENDING: 'bg-slate-50 text-slate-700 border-slate-200',
  REVIEWING: 'bg-amber-50 text-amber-800 border-amber-200',
  INTERVIEW: 'bg-sky-50 text-sky-800 border-sky-200',
  ACCEPTED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  REJECTED: 'bg-rose-50 text-rose-800 border-rose-200',
}

const errorMessage = (error, fallback) =>
  typeof error?.response?.data?.message === 'string'
    ? error.response.data.message
    : error?.message || fallback

export default function RecruiterApplications() {
  const { company, loading: loadingCompanies } = useCompany()
  const companyId = company?.companyId
  const currentCompanyId = useRef(companyId)
  currentCompanyId.current = companyId

  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [viewingId, setViewingId] = useState(null)
  const [updatingId, setUpdatingId] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedJob, setSelectedJob] = useState('ALL')
  const [selectedStatus, setSelectedStatus] = useState('ALL')

  // State cho Modal AI Candidate Matching
  const [aiModalOpen, setAiModalOpen] = useState(false)
  const [aiCandidates, setAiCandidates] = useState([])
  const [loadingAi, setLoadingAi] = useState(false)
  const [selectedJobForAi, setSelectedJobForAi] = useState(null)

  useEffect(() => {
    let cancelled = false
    setApplications([])
    setSelectedJob('ALL')
    setSelectedStatus('ALL')
    setError('')
    setSuccess('')

    if (!companyId) {
      setLoading(false)
      return () => {
        cancelled = true
      }
    }

    setLoading(true)
    async function loadApplications() {
      try {
        const data = await applicationApi.getCompanyApplications(companyId)
        if (!cancelled) setApplications(Array.isArray(data) ? data : data?.content || [])
      } catch (err) {
        if (!cancelled) setError(errorMessage(err, 'Không thể tải hồ sơ ứng viên.'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    loadApplications()
    return () => {
      cancelled = true
    }
  }, [companyId])

  const jobOptions = useMemo(
    () => [...new Set(applications.map((app) => app.jobTitle).filter(Boolean))],
    [applications]
  )

  const filteredApplications = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase()
    return applications.filter((app) => {
      const matchesKeyword =
        !keyword ||
        [app.candidateName, app.candidateEmail, app.jobTitle].some((value) =>
          value?.toLowerCase().includes(keyword)
        )
      return (
        matchesKeyword &&
        (selectedJob === 'ALL' || app.jobTitle === selectedJob) &&
        (selectedStatus === 'ALL' || app.status === selectedStatus)
      )
    })
  }, [applications, searchTerm, selectedJob, selectedStatus])

  async function handleViewCV(app) {
    if (!app.resumeUrl) return
    setError('')
    setViewingId(app.id)
    try {
      await openResumePdf(app.resumeUrl)
    } catch (err) {
      setError(errorMessage(err, 'Không thể mở CV của ứng viên.'))
    } finally {
      setViewingId(null)
    }
  }

  // Cập nhật trạng thái ứng viên thật về PostgreSQL
  async function handleStatusChange(app, newStatus) {
    if (!companyId || newStatus === app.status || updatingId !== null) return
    const targetCompanyId = companyId
    setUpdatingId(app.id)
    setError('')
    setSuccess('')
    try {
      const updated = await applicationApi.updateStatus(targetCompanyId, app.id, newStatus)
      if (currentCompanyId.current !== targetCompanyId) return
      setApplications((current) =>
        current.map((item) =>
          item.id === app.id
            ? { ...item, ...updated, status: updated?.status || newStatus }
            : item
        )
      )
      setSuccess(
        `Đã cập nhật trạng thái của ${app.candidateName || app.candidateEmail} thành "${
          statuses.find((s) => s.value === newStatus)?.label
        }".`
      )
    } catch (err) {
      if (currentCompanyId.current === targetCompanyId) {
        setError(errorMessage(err, 'Không thể cập nhật trạng thái ứng tuyển.'))
      }
    } finally {
      setUpdatingId(null)
    }
  }

  // Gọi API AI Gợi ý Ứng viên cho tin đăng cụ thể
  const handleOpenAiMatching = async (jobId, jobTitle) => {
    if (!companyId || !jobId) return
    setSelectedJobForAi({ id: jobId, title: jobTitle })
    setAiModalOpen(true)
    setLoadingAi(true)
    try {
      const res = await api.get(
        `/recruiter/companies/${companyId}/jobs/${jobId}/recommended-candidates`,
        { params: { page: 0, size: 10 } }
      )
      const data = res.data?.data?.content || res.data?.content || []
      setAiCandidates(data)
    } catch (err) {
      console.error('Lỗi khi lấy AI Candidates:', err)
      setAiCandidates([])
    } finally {
      setLoadingAi(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Hồ sơ tuyển dụng"
        title="Ứng viên"
        description={
          company
            ? `Quản lý hồ sơ ứng tuyển của ${company.name}.`
            : 'Xem CV ứng viên và cập nhật trạng thái theo quy trình tuyển dụng.'
        }
      />

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          {success}
        </div>
      )}

      <div className="card rounded-xl border border-slate-200 bg-white p-6">
        <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              aria-label="Tìm ứng viên"
              placeholder="Tên ứng viên, email, vị trí..."
              className="w-full rounded-lg border border-slate-200 py-2 pl-10 pr-4 text-sm outline-none focus:border-jade-500 focus:ring-1 focus:ring-jade-500"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <select
              aria-label="Lọc vị trí"
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={selectedJob}
              onChange={(event) => setSelectedJob(event.target.value)}
            >
              <option value="ALL">Tất cả vị trí</option>
              {jobOptions.map((job) => (
                <option key={job} value={job}>
                  {job}
                </option>
              ))}
            </select>
            <select
              aria-label="Lọc trạng thái"
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              value={selectedStatus}
              onChange={(event) => setSelectedStatus(event.target.value)}
            >
              <option value="ALL">Tất cả trạng thái</option>
              {statuses.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading || loadingCompanies ? (
          <div className="py-12 text-center text-sm text-slate-500">Đang tải hồ sơ ứng viên...</div>
        ) : !companyId ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Hãy chọn hoặc tạo công ty trước khi xem hồ sơ ứng viên.
          </div>
        ) : filteredApplications.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Không tìm thấy hồ sơ ứng tuyển phù hợp.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 font-semibold text-slate-700">
                <tr>
                  <th className="p-4">Ứng viên</th>
                  <th className="p-4">Vị trí</th>
                  <th className="p-4">Kinh nghiệm</th>
                  <th className="p-4">Trạng thái</th>
                  <th className="p-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-600">
                {filteredApplications.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50">
                    <td className="p-4">
                      <p className="font-semibold text-ink">{app.candidateName || app.candidateEmail}</p>
                      {app.candidateEmail && (
                        <p className="text-xs text-slate-500">{app.candidateEmail}</p>
                      )}
                    </td>
                    <td className="p-4">
                      <p className="font-medium text-slate-900">{app.jobTitle}</p>
                      <button
                        type="button"
                        onClick={() => handleOpenAiMatching(app.jobId, app.jobTitle)}
                        className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 hover:underline"
                      >
                        <Sparkles size={12} /> AI Gợi ý tương tự
                      </button>
                    </td>
                    <td className="p-4">
                      {app.candidateExperienceYears != null
                        ? `${app.candidateExperienceYears} năm`
                        : '—'}
                    </td>
                    <td className="p-4">
                      <select
                        aria-label={`Trạng thái ứng tuyển của ${app.candidateName || app.candidateEmail}`}
                        title="Thay đổi trạng thái ứng tuyển"
                        value={app.status || 'PENDING'}
                        onChange={(event) => handleStatusChange(app, event.target.value)}
                        disabled={updatingId !== null}
                        className={`max-w-[170px] cursor-pointer rounded-lg border px-3 py-2 text-xs font-semibold outline-none focus:ring-2 focus:ring-jade-200 disabled:cursor-wait disabled:opacity-60 ${
                          statusColors[app.status] || statusColors.PENDING
                        }`}
                      >
                        {statuses.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                      {updatingId === app.id && (
                        <p className="mt-1 text-xs text-muted">Đang lưu...</p>
                      )}
                    </td>
                    <td className="p-4 text-right">
                      {app.resumeUrl ? (
                        <button
                          type="button"
                          onClick={() => handleViewCV(app)}
                          disabled={viewingId === app.id}
                          className="inline-flex items-center gap-1.5 font-semibold text-jade-700 hover:underline disabled:cursor-wait disabled:opacity-50"
                        >
                          <FileText size={16} />
                          {viewingId === app.id ? 'Đang mở...' : 'Xem CV'}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Không có CV</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal AI Gợi ý Ứng viên theo tin tuyển dụng */}
      {aiModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden border border-slate-200 shadow-xl">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-slate-900 text-base">
                  AI Gợi ý ứng viên cho: {selectedJobForAi?.title}
                </h3>
              </div>
              <button onClick={() => setAiModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-4">
              {loadingAi ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  Đang phân tích và đối soát hồ sơ ứng viên...
                </div>
              ) : aiCandidates.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  Chưa tìm thấy ứng viên tiềm năng phù hợp với tiêu chí bài đăng này.
                </div>
              ) : (
                aiCandidates.map((item, idx) => (
                  <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-slate-900">{item.candidate?.fullName}</h4>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                        {item.matchScore}% Phù hợp
                      </span>
                    </div>
                    <p className="text-xs text-emerald-700 font-semibold">{item.candidate?.headline}</p>
                    <div className="flex flex-wrap gap-3 text-xs text-slate-500">
                      <span className="flex items-center gap-1"><Award size={13} /> {item.candidate?.experienceYears} năm KN</span>
                      <span className="flex items-center gap-1"><MapPin size={13} /> {item.candidate?.location}</span>
                      <span className="flex items-center gap-1"><Mail size={13} /> {item.candidate?.email}</span>
                      <span className="flex items-center gap-1"><Phone size={13} /> {item.candidate?.phoneNumber}</span>
                    </div>
                    {item.matchReasons && item.matchReasons.length > 0 && (
                      <div className="mt-2 text-xs text-slate-600 bg-white p-2.5 rounded-lg border">
                        <span className="font-semibold text-slate-800 block mb-1">Lý do gợi ý từ AI:</span>
                        <ul className="list-disc pl-4 space-y-0.5">
                          {item.matchReasons.map((r, rIdx) => (
                            <li key={rIdx}>{r}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="p-4 border-t border-slate-200 bg-white flex justify-end">
              <button onClick={() => setAiModalOpen(false)} className="btn-secondary py-2 px-4 text-xs">
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}