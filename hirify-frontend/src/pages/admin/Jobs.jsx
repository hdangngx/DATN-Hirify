import {
  AlertCircle,
  CheckCircle,
  Eye,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import DashboardDialog from '../../components/DashboardDialog'
import EmptyState from '../../components/EmptyState'
import PageHeader from '../../components/PageHeader'
import Pagination from '../../components/Pagination'
import StatusBadge from '../../components/StatusBadge'
import api from '../../services/api'
import DeleteDialog from './DeleteDialog'
import './admin-p26c.css'

export default function AdminJobs() {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [keyword, setKeyword] = useState('')
  const [statusFilter, setStatusFilter] = useState('PENDING_APPROVAL')
  const [riskFilter, setRiskFilter] = useState('ALL')
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [selectedJob, setSelectedJob] = useState(null)
  const [rejectModalOpen, setRejectModalOpen] = useState(false)
  const [rejectTargetId, setRejectTargetId] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [actionLoading, setActionLoading] = useState(false)
  const [toast, setToast] = useState(null)

  const showToast = (message, type = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const fetchJobs = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = {
        page,
        size: 10,
        status: statusFilter,
      }
      if (keyword.trim()) params.keyword = keyword.trim()

      const response = await api.get('/admin/jobs', { params })
      const data = response.data?.data?.content
        ? response.data.data
        : response.data?.data?.data || response.data?.data || response.data

      if (data && data.content) {
        setJobs(data.content)
        const total = Number(
          data.totalElements ?? data.page?.totalElements ?? data.content.length
        )
        setTotalPages(
          Number(
            data.totalPages ??
              data.page?.totalPages ??
              (total > 0 ? Math.ceil(total / 10) : 0)
          )
        )
        setTotalElements(total)
      } else if (Array.isArray(data)) {
        setJobs(data)
        setTotalPages(1)
        setTotalElements(data.length)
      } else {
        setJobs([])
      }
    } catch (err) {
      console.error('Lỗi khi tải danh sách tin tuyển dụng:', err)
      setError('Không thể tải danh sách bài đăng tuyển dụng.')
    } finally {
      setLoading(false)
    }
  }, [page, keyword, statusFilter])

  useEffect(() => {
    fetchJobs()
  }, [fetchJobs])

  const handleApprove = async (jobId) => {
    setActionLoading(true)
    try {
      await api.patch(`/admin/jobs/${jobId}/approve`)
      showToast('Đã phê duyệt tin tuyển dụng thành công!')
      fetchJobs()
      if (selectedJob && selectedJob.id === jobId) {
        setSelectedJob((prev) => ({ ...prev, status: 'PUBLISHED' }))
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Không thể duyệt bài đăng', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const openRejectModal = (jobId) => {
    setRejectTargetId(jobId)
    setRejectReason('')
    setRejectModalOpen(true)
  }

  const handleConfirmReject = async () => {
    if (!rejectTargetId) return
    setActionLoading(true)
    try {
      await api.patch(`/admin/jobs/${rejectTargetId}/reject`, null, {
        params: { reason: rejectReason },
      })
      showToast('Đã từ chối tin tuyển dụng!')
      setRejectModalOpen(false)
      setRejectTargetId(null)
      fetchJobs()
      if (selectedJob && selectedJob.id === rejectTargetId) {
        setSelectedJob((prev) => ({ ...prev, status: 'REJECTED' }))
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Không thể từ chối tin', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const handleDelete = async (jobId) => {
    setDeleteTarget(null)
    setActionLoading(true)
    try {
      await api.delete(`/admin/jobs/${jobId}`)
      showToast('Đã xóa bài đăng thành công!')
      if (selectedJob && selectedJob.id === jobId) {
        setSelectedJob(null)
      }
      fetchJobs()
    } catch (err) {
      showToast(err.response?.data?.message || 'Không thể xóa bài đăng', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const formatSalary = (min, max) => {
    if (!min && !max) return 'Thỏa thuận'
    if (min && !max) return `Từ ${(min / 1000000).toFixed(0)} tr`
    if (!min && max) return `Đến ${(max / 1000000).toFixed(0)} tr`
    return `${(min / 1000000).toFixed(0)} - ${(max / 1000000).toFixed(0)} triệu VNĐ`
  }

  const riskSummary = useMemo(() => {
    const counts = { MALICIOUS: 0, SUSPICIOUS: 0, SAFE: 0 }
    for (const j of jobs) {
      if (j.riskLevel === 'MALICIOUS') counts.MALICIOUS += 1
      else if (j.riskLevel === 'SUSPICIOUS') counts.SUSPICIOUS += 1
      else counts.SAFE += 1
    }
    return counts
  }, [jobs])

  const displayedJobs = useMemo(() => {
    if (riskFilter === 'ALL') return jobs
    if (riskFilter === 'SAFE') {
      return jobs.filter((j) => j.riskLevel !== 'MALICIOUS' && j.riskLevel !== 'SUSPICIOUS')
    }
    return jobs.filter((j) => j.riskLevel === riskFilter)
  }, [jobs, riskFilter])

  const renderRiskCell = (j) => {
    const isMalicious = j.riskLevel === 'MALICIOUS'
    const isSuspicious = j.riskLevel === 'SUSPICIOUS'
    const score = j.trustScore != null ? Number(j.trustScore) : isMalicious ? 0 : 100
    const toneClass = isMalicious
      ? 'is-malicious'
      : isSuspicious
      ? 'is-suspicious'
      : 'is-safe'

    return (
      <div className="p26c-risk-cell">
        <div>
          {isMalicious ? (
            <StatusBadge tone="danger" label="Độc hại" />
          ) : isSuspicious ? (
            <StatusBadge
              tone="warning"
              label={j.trustScore != null ? `Nghi vấn (${j.trustScore}%)` : 'Nghi vấn'}
            />
          ) : (
            <StatusBadge
              tone="positive"
              label={j.trustScore != null ? `An toàn (${j.trustScore}%)` : 'An toàn'}
            />
          )}
        </div>
        {j.trustScore != null && (
          <div className="p26c-trust-track" aria-hidden="true">
            <div
              className={`p26c-trust-fill ${toneClass}`}
              style={{ width: `${Math.max(4, Math.min(100, score))}%` }}
            />
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="admin-page p26c-admin workspace-page">
      {toast && (
        <div
          className="admin-feedback admin-toast"
          role={toast.type === 'error' ? 'alert' : 'status'}
        >
          {toast.message}
        </div>
      )}

      <PageHeader
        eyebrow="Kiểm duyệt & An toàn"
        title="Kiểm duyệt tin tuyển dụng"
        description={`Đánh giá rủi ro nội dung từ AI Scanner và phê duyệt bài đăng · ${totalElements.toLocaleString('vi-VN')} tin`}
        action={
          <button
            type="button"
            onClick={fetchJobs}
            disabled={loading}
            className="btn-secondary"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
            Làm mới
          </button>
        }
      />

      {/* Command Bar */}
      <div className="p26c-toolbar p26c-enter p26c-enter-1">
        <search className="p26c-search-box">
          <label htmlFor="admin-job-search" className="sr-only">
            Tìm tin tuyển dụng
          </label>
          <Search size={15} className="p26c-search-icon" aria-hidden="true" />
          <input
            id="admin-job-search"
            type="search"
            className="input p26c-search-input"
            placeholder="Tìm theo tiêu đề hoặc công ty..."
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value)
              setPage(0)
            }}
          />
          {keyword && (
            <button
              type="button"
              onClick={() => {
                setKeyword('')
                setPage(0)
              }}
              aria-label="Xóa từ khóa"
              className="p26c-search-clear"
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </search>

        <div className="p26c-tabs" role="group" aria-label="Trạng thái tin">
          {[
            { id: 'PENDING_APPROVAL', label: 'Cần kiểm duyệt' },
            { id: 'PUBLISHED', label: 'Đang hiển thị' },
            { id: 'REJECTED_CLOSED', label: 'Từ chối / Đã đóng' },
            { id: 'ALL', label: 'Tất cả' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setStatusFilter(tab.id)
                setPage(0)
              }}
              className="p26c-tab"
              aria-pressed={statusFilter === tab.id}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* AI Risk Filter Strip */}
      {!loading && jobs.length > 0 && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e1e6dc] bg-[#fafaf6] px-4 py-2.5 p26c-enter p26c-enter-1"
          role="group"
          aria-label="Lọc theo mức độ rủi ro AI"
        >
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-muted">
            <ShieldCheck size={15} className="text-jade-700" aria-hidden="true" />
            Sàng lọc AI trên trang hiện tại:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'ALL', label: `Tất cả (${jobs.length})` },
              { id: 'MALICIOUS', label: `Độc hại (${riskSummary.MALICIOUS})` },
              { id: 'SUSPICIOUS', label: `Nghi vấn (${riskSummary.SUSPICIOUS})` },
              { id: 'SAFE', label: `An toàn (${riskSummary.SAFE})` },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setRiskFilter(item.id)}
                aria-pressed={riskFilter === item.id}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  riskFilter === item.id
                    ? 'border-[#18251d] bg-[#18251d] text-white'
                    : 'border-[#dce3d8] bg-white text-muted hover:text-ink'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Jobs Moderation Table */}
      <div className="p26c-panel admin-table-frame p26c-enter p26c-enter-2">
        {loading ? (
          <div className="space-y-3 p-5" role="status">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="p26c-skel h-14 w-full" />
            ))}
          </div>
        ) : error ? (
          <div className="admin-state" role="alert">
            {error}
          </div>
        ) : displayedJobs.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="Không có tin tuyển dụng phù hợp"
              description="Thử chọn bộ lọc trạng thái hoặc mức độ rủi ro AI khác."
            />
          </div>
        ) : (
          <>
            <p className="admin-table-hint">Cuộn ngang để xem thêm cột và thao tác.</p>
            <div className="dashboard-scroll" tabIndex={0} role="region" aria-label="Danh sách tin tuyển dụng">
              <table role="table" className="admin-table w-full min-w-[760px] text-left">
                <thead role="rowgroup">
                  <tr role="row">
                    <th role="columnheader" scope="col">Tin tuyển dụng</th>
                    <th role="columnheader" scope="col">Công ty</th>
                    <th role="columnheader" scope="col">Mức lương &amp; Nơi làm</th>
                    <th role="columnheader" scope="col">Sàng lọc AI</th>
                    <th role="columnheader" scope="col">Trạng thái</th>
                    <th role="columnheader" scope="col" className="text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  {displayedJobs.map((j) => (
                    <tr role="row" key={j.id}>
                      <th role="rowheader" scope="row" data-primary>
                        <button
                          type="button"
                          onClick={() => setSelectedJob(j)}
                          className="text-left font-semibold text-ink hover:text-jade-700 hover:underline"
                        >
                          {j.title}
                        </button>
                        <div className="mt-0.5 text-xs font-normal text-muted">
                          {j.category || 'Khác'}
                          {j.jobType && ` · ${j.jobType}`}
                        </div>
                      </th>
                      <td role="cell" className="font-medium">
                        <span className="admin-cell-label" aria-hidden="true">Công ty</span>
                        <div>{j.company?.name || 'Doanh nghiệp'}</div>
                      </td>
                      <td role="cell">
                        <span className="admin-cell-label" aria-hidden="true">Lương và địa điểm</span>
                        <div>
                          <div className="font-semibold text-[#2f5235]">
                            {formatSalary(j.minSalary, j.maxSalary)}
                          </div>
                          <div className="text-xs text-muted">{j.location || '—'}</div>
                        </div>
                      </td>
                      <td role="cell">
                        <span className="admin-cell-label" aria-hidden="true">Sàng lọc AI</span>
                        {renderRiskCell(j)}
                      </td>
                      <td role="cell">
                        <span className="admin-cell-label" aria-hidden="true">Trạng thái</span>
                        <div>
                          <StatusBadge status={j.status} />
                        </div>
                      </td>
                      <td role="cell" className="text-right whitespace-nowrap">
                        <span className="admin-cell-label" aria-hidden="true">Thao tác</span>
                        <div>
                          <div className="admin-row-actions flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setSelectedJob(j)}
                              title="Xem chi tiết"
                              aria-label={`Xem chi tiết ${j.title}`}
                              className="admin-icon-action"
                            >
                              <Eye size={16} aria-hidden="true" />
                              <span className="admin-action-label" aria-hidden="true">Chi tiết</span>
                            </button>
                            {j.status !== 'PUBLISHED' && (
                              <button
                                type="button"
                                onClick={() => handleApprove(j.id)}
                                disabled={actionLoading}
                                title="Phê duyệt bài đăng"
                                aria-label={`Phê duyệt ${j.title}`}
                                className="admin-icon-action"
                                data-action="approve"
                              >
                                <CheckCircle size={16} aria-hidden="true" />
                                <span className="admin-action-label" aria-hidden="true">Phê duyệt</span>
                              </button>
                            )}
                            {j.status !== 'REJECTED' && (
                              <button
                                type="button"
                                onClick={() => openRejectModal(j.id)}
                                disabled={actionLoading}
                                title="Từ chối duyệt"
                                aria-label={`Từ chối ${j.title}`}
                                className="admin-icon-action"
                                data-action="reject"
                              >
                                <XCircle size={16} aria-hidden="true" />
                                <span className="admin-action-label" aria-hidden="true">Từ chối</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(j)}
                              disabled={actionLoading}
                              title="Xóa tin đăng"
                              aria-label={`Xóa ${j.title}`}
                              className="admin-icon-action"
                              data-action="delete"
                            >
                              <Trash2 size={16} aria-hidden="true" />
                              <span className="admin-action-label" aria-hidden="true">Xóa</span>
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        <Pagination
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          pageSize={10}
          onPageChange={setPage}
        />
      </div>

      {deleteTarget && (
        <DeleteDialog
          title="Xóa tin tuyển dụng"
          onClose={() => setDeleteTarget(null)}
          onConfirm={() => handleDelete(deleteTarget.id)}
          busy={actionLoading}
        >
          Tin “{deleteTarget.title}” sẽ bị xóa vĩnh viễn.
        </DeleteDialog>
      )}

      {/* Inspector Modal */}
      {selectedJob && (
        <DashboardDialog labelledBy="admin-job-title" onClose={() => setSelectedJob(null)}>
          <div className="w-2xl max-w-full overflow-hidden">
            <div className="flex items-start justify-between gap-4 border-b border-[#e5ebe1] bg-[#fafaf6] p-5 sm:p-6">
              <div className="min-w-0">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <StatusBadge status={selectedJob.status} />
                  {selectedJob.riskLevel === 'MALICIOUS' ? (
                    <StatusBadge tone="danger" label="AI: Độc hại" />
                  ) : selectedJob.riskLevel === 'SUSPICIOUS' ? (
                    <StatusBadge
                      tone="warning"
                      label={`AI: Nghi vấn (${selectedJob.trustScore}%)`}
                    />
                  ) : (
                    <StatusBadge
                      tone="positive"
                      label={`AI: An toàn (${selectedJob.trustScore ?? 100}%)`}
                    />
                  )}
                </div>
                <h3 id="admin-job-title" className="text-xl font-bold text-ink">
                  {selectedJob.title}
                </h3>
                <p className="mt-1 text-xs text-muted">
                  {selectedJob.company?.name || 'Doanh nghiệp'} · {selectedJob.location || 'N/A'} ·{' '}
                  {formatSalary(selectedJob.minSalary, selectedJob.maxSalary)}
                </p>
              </div>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => setSelectedJob(null)}
                className="admin-icon-action"
              >
                <X size={19} aria-hidden="true" />
              </button>
            </div>

            <div className="max-h-[60vh] space-y-4 overflow-y-auto p-5 text-sm sm:p-6">
              {selectedJob.aiWarning && (
                <div
                  className="flex items-start gap-2.5 rounded-xl border border-[#edd5a1] bg-[#fcf2dc] p-3.5 text-xs text-[#7a4b12]"
                  role="alert"
                >
                  <ShieldAlert size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>
                    <strong>Cảnh báo AI Scanner:</strong> {selectedJob.aiWarning}
                  </span>
                </div>
              )}

              <div>
                <h4 className="mb-1.5 text-xs font-bold uppercase tracking-wide text-muted">
                  Mô tả công việc
                </h4>
                <div className="whitespace-pre-line rounded-xl border border-[#e5ebe1] bg-[#fafaf7] p-4 text-sm leading-relaxed text-ink">
                  {selectedJob.description}
                </div>
              </div>

              {selectedJob.requirements && (
                <div>
                  <h4 className="mb-1.5 text-xs font-bold uppercase tracking-wide text-muted">
                    Yêu cầu ứng viên
                  </h4>
                  <div className="whitespace-pre-line rounded-xl border border-[#e5ebe1] bg-[#fafaf7] p-4 text-sm leading-relaxed text-ink">
                    {selectedJob.requirements}
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#e5ebe1] bg-[#fafaf6] p-4 sm:px-6">
              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="btn-secondary"
              >
                Đóng
              </button>
              {selectedJob.status !== 'REJECTED' && (
                <button
                  type="button"
                  onClick={() => openRejectModal(selectedJob.id)}
                  disabled={actionLoading}
                  className="btn-danger"
                >
                  Từ chối
                </button>
              )}
              {selectedJob.status !== 'PUBLISHED' && (
                <button
                  type="button"
                  onClick={() => handleApprove(selectedJob.id)}
                  disabled={actionLoading}
                  className="btn-primary"
                >
                  Phê duyệt bài đăng
                </button>
              )}
            </div>
          </div>
        </DashboardDialog>
      )}

      {/* Reject Reason Modal */}
      {rejectModalOpen && (
        <DashboardDialog
          labelledBy="admin-job-reject-title"
          onClose={() => setRejectModalOpen(false)}
        >
          <div className="w-md max-w-full overflow-hidden">
            <div className="border-b border-[#e5ebe1] bg-[#fafaf6] p-5 sm:p-6">
              <h3 id="admin-job-reject-title" className="text-lg font-bold text-ink">
                Từ chối bài đăng tuyển dụng
              </h3>
              <p className="mt-1 text-xs text-muted">
                Nhập lý do để nhà tuyển dụng nắm rõ và chỉnh sửa lại tin.
              </p>
            </div>
            <div className="space-y-4 p-5 sm:p-6">
              <div>
                <label className="label" htmlFor="admin-reject-reason">
                  Lý do từ chối
                </label>
                <textarea
                  rows={4}
                  placeholder="VD: Nội dung vi phạm chính sách, sai lệch thông tin..."
                  id="admin-reject-reason"
                  data-initial-focus
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  className="input resize-y"
                />
              </div>
              <div className="flex flex-wrap justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setRejectModalOpen(false)}
                  className="btn-secondary"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  onClick={handleConfirmReject}
                  disabled={actionLoading}
                  className="btn-danger"
                >
                  {actionLoading ? 'Đang xử lý...' : 'Xác nhận từ chối'}
                </button>
              </div>
            </div>
          </div>
        </DashboardDialog>
      )}
    </div>
  )
}
