import { FileText, Search, Calendar, Video, Clock, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { collectPages, paginate } from '../../utils/dataIntegrity'
import { Link } from 'react-router'
import DashboardDialog from '../../components/DashboardDialog'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
import applicationApi from '../../services/applicationApi'
import { openResumePdf } from '../../services/resumeFileService'
import interviewApi from '../../services/interviewApi'
import Pagination from '../../components/Pagination'

export default function CandidateApplications() {
  const [applications, setApplications] = useState([])
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(0)
  const latestRequest = useRef(0)
  const pageSize = 10

  // State cho Modal xem chi tiết Lịch phỏng vấn
  const [interviewDetail, setInterviewDetail] = useState(null)
  const [showInterviewModal, setShowInterviewModal] = useState(false)
  const interviewTrigger = useRef(null)
  const [loadingInterviewId, setLoadingInterviewId] = useState(null)

  useEffect(() => {
    loadApplications()
    return () => { latestRequest.current++ }
  }, [])

  async function loadApplications() {
    const id = ++latestRequest.current
    const isCurrent = () => id === latestRequest.current
    setLoading(true)
    setError('')
    try {
      const items = await collectPages((page, size) => applicationApi.getMyApplications(page, size), { isCurrent })
      if (isCurrent()) setApplications(items)
    } catch (err) {
      if (!isCurrent()) return
      setApplications([])
      setError(err?.response?.data?.message || err.message || 'Không thể tải hồ sơ đã ứng tuyển.')
    } finally {
      if (isCurrent()) setLoading(false)
    }
  }

  const filtered = useMemo(() => {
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
  const { content: rows, totalPages, totalElements, page: safePage } = paginate(filtered, page, pageSize)
  useEffect(() => { if (!loading && page !== safePage) setPage(safePage) }, [loading, page, safePage])

  const handleOpenResume = async (resumeUrl) => {
    if (!resumeUrl) return
    try {
      await openResumePdf(resumeUrl)
    } catch (err) {
      alert(err?.message || 'Không thể mở CV.')
    }
  }

  // Xem chi tiết lịch phỏng vấn khi trạng thái là INTERVIEW
  const handleCheckInterview = async (applicationId) => {
    try {
      setLoadingInterviewId(applicationId)
      const data = await interviewApi.getInterviewByApplication(applicationId)
      if (data) {
        setInterviewDetail(data)
        setShowInterviewModal(true)
      } else {
        alert('Nhà tuyển dụng đã chọn bạn vào vòng Phỏng vấn. Thông tin thời gian và đường dẫn họp cụ thể sẽ được cập nhật sớm.')
      }
    } catch (err) {
      alert(err?.response?.data?.message || 'Không thể lấy thông tin chi tiết lịch phỏng vấn.')
    } finally {
      setLoadingInterviewId(null)
    }
  }

  return (
    <div className="workspace-page">
      <PageHeader
        eyebrow="Theo dõi hồ sơ"
        title="Việc làm đã ứng tuyển"
        description="Tra cứu vị trí đã ứng tuyển, trạng thái hồ sơ và lịch phỏng vấn."
      />

      <div className="workspace-filters card p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              aria-label="Tìm hồ sơ ứng tuyển"
              className="input pl-10"
              value={keyword}
              onChange={(e) => { setKeyword(e.target.value); setPage(0) }}
              placeholder="Tìm theo vị trí hoặc công ty..."
            />
          </div>
          <select aria-label="Trạng thái ứng tuyển" className="input sm:w-52" value={status} onChange={(e) => { setStatus(e.target.value); setPage(0) }}>
            <option value="">Tất cả trạng thái</option>
            <option value="PENDING">Chờ xử lý</option>
            <option value="REVIEWING">Đang xem xét</option>
            <option value="INTERVIEW">Phỏng vấn</option>
            <option value="ACCEPTED">Đã nhận</option>
            <option value="REJECTED">Từ chối</option>
          </select>
        </div>
      </div>

      {error && <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700" role="alert">{error} <button className="btn-secondary" onClick={loadApplications}>Thử lại</button></div>}
      {loading && <div className="card mt-5 p-8 text-muted">Đang tải hồ sơ...</div>}

      {!loading && !error && (
        <div className="mt-5 space-y-4">
          {rows.map((app) => (
            <article key={app.id} className="workspace-record card card-hover p-5">
              <div className="workspace-record-row">
                <div className="workspace-record-icon grid h-12 w-12 place-items-center rounded-xl bg-jade-50 text-jade-700">
                  <FileText size={21} />
                </div>
                <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                  <Link viewTransition to={`/jobs/${app.jobId}`} className="text-lg font-semibold hover:text-jade-700">
                    {app.jobTitle}
                  </Link>
                  <p className="mt-1 text-base text-slate-500">
                    {app.companyName} • Nộp ngày {formatDate(app.appliedAt)}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    {app.resumeUrl && (
                      <button
                        type="button"
                        onClick={() => handleOpenResume(app.resumeUrl)}
                        className="inline-block text-sm font-semibold text-jade-700 hover:underline"
                      >
                        Xem CV đã nộp
                      </button>
                    )}

                    {/* Nút bấm xem lịch phỏng vấn nếu hồ sơ đã sang trạng thái INTERVIEW */}
                    {app.status === 'INTERVIEW' && (
                      <button
                        type="button"
                        disabled={loadingInterviewId === app.id}
                        onClick={(event) => {
                          interviewTrigger.current = event.currentTarget
                          handleCheckInterview(app.id)
                        }}
                        className="workspace-action inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 border border-emerald-300 hover:bg-emerald-100 transition shadow-xs"
                      >
                        <Calendar size={13} className="text-emerald-600" />
                        {loadingInterviewId === app.id ? 'Đang mở...' : 'Lịch phỏng vấn đã xếp'}
                      </button>
                    )}
                  </div>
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
          <Pagination
            page={safePage}
            totalPages={totalPages}
            totalElements={totalElements}
            pageSize={pageSize}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* Modal hiển thị chi tiết Lịch phỏng vấn cho Ứng viên */}
      {showInterviewModal && interviewDetail && (
        <DashboardDialog labelledBy="candidate-interview-title" returnFocus={interviewTrigger} onClose={() => setShowInterviewModal(false)}>
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <h3 id="candidate-interview-title" className="font-bold text-slate-900 text-lg flex items-center gap-2">
                <Calendar className="text-emerald-600 w-5 h-5" /> Thư mời & Lịch phỏng vấn
              </h3>
              <button
                type="button"
                onClick={() => setShowInterviewModal(false)}
                aria-label="Đóng"
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X size={18} />
              </button>
            </div>

            <div className="text-sm space-y-3 text-slate-700">
              <div>
                <span className="text-xs text-slate-400 block">Doanh nghiệp</span>
                <p className="font-semibold text-slate-900 text-base">{interviewDetail.companyName || 'Doanh nghiệp'}</p>
              </div>

              <div>
                <span className="text-xs text-slate-400 block">Vị trí ứng tuyển</span>
                <p className="font-medium text-slate-800">{interviewDetail.jobTitle || 'Vị trí tuyển dụng'}</p>
              </div>

              <div>
                <span className="text-xs text-slate-400 block mb-1">Thời gian phỏng vấn</span>
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl font-bold text-emerald-900 text-base flex items-center gap-2">
                  <Clock size={16} className="text-emerald-600" />
                  {interviewDetail.interviewTime
                    ? new Date(interviewDetail.interviewTime).toLocaleString('vi-VN')
                    : 'Chưa xác định thời gian'}
                </div>
              </div>

              <div>
                <span className="text-xs text-slate-400 block mb-1">Hình thức / Địa điểm tham dự</span>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl break-all text-xs">
                  {interviewDetail.locationOrLink?.startsWith('http') ? (
                    <a
                      href={interviewDetail.locationOrLink}
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-600 underline font-semibold flex items-center gap-1.5"
                    >
                      <Video size={15} /> Vào phòng phỏng vấn trực tuyến
                    </a>
                  ) : (
                    <span className="font-medium text-slate-800">
                      {interviewDetail.locationOrLink || 'Chưa cập nhật địa điểm hoặc link phỏng vấn'}
                    </span>
                  )}
                </div>
              </div>

              {interviewDetail.interviewerName && (
                <div>
                  <span className="text-xs text-slate-400 block">Người / Hội đồng phỏng vấn</span>
                  <p className="font-medium text-slate-800">{interviewDetail.interviewerName}</p>
                </div>
              )}

              {interviewDetail.notes && (
                <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-xl text-xs text-amber-900">
                  <strong>Ghi chú từ Nhà tuyển dụng:</strong>
                  <p className="mt-1 whitespace-pre-line">{interviewDetail.notes}</p>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setShowInterviewModal(false)}
                className="btn-primary py-2 px-5 text-xs"
              >
                Đã rõ
              </button>
            </div>
          </div>
        </DashboardDialog>
      )}
    </div>
  )
}

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('vi-VN')
}