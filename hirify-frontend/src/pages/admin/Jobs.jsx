import React, { useState, useEffect, useCallback } from 'react'
import adminApi from '../../services/adminApi'
import PageHeader from '../../components/PageHeader'
import {
  Search,
  Eye,
  CheckCircle,
  XCircle,
  Trash2,
  AlertTriangle,
  Building2,
  MapPin,
  Clock,
  Filter,
  RefreshCw,
  X,
} from 'lucide-react'

const Jobs = () => {
  const [allJobs, setAllJobs] = useState([])
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [searchTerm, setSearchTerm] = useState('')
  const [activeTab, setActiveTab] = useState('ALL')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [selectedJob, setSelectedJob] = useState(null)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [rejecting, setRejecting] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [jobToDelete, setJobToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [toast, setToast] = useState({ show: false, message: '', type: 'info' })

  const showToastNotification = (message, type = 'success') => {
    setToast({ show: true, message, type })
    setTimeout(() => setToast({ show: false, message: '', type: 'info' }), 4000)
  }

  const fetchJobs = useCallback(async () => {
    setLoading(true)
    try {
      const params = {
        page: 0,
        size: 200,
        status: activeTab,
        keyword: searchTerm.trim() || undefined,
      }
      const response = await adminApi.getJobs(params)
      const data = response.data?.data || response.data || {}
      const content = data.content || data.jobs || (Array.isArray(data) ? data : [])
      setAllJobs(content)
    } catch (error) {
      console.error('Lỗi khi tải danh sách tin tuyển dụng:', error)
      showToastNotification('Không thể tải danh sách tin tuyển dụng!', 'error')
    } finally {
      setLoading(false)
    }
  }, [activeTab, searchTerm])

  useEffect(() => {
    fetchJobs()
  }, [fetchJobs])

  useEffect(() => {
    let filtered = [...allJobs]

    if (activeTab === 'PENDING') {
      filtered = filtered.filter(
        (job) => job.status === 'PENDING_APPROVAL' || job.status === 'DRAFT'
      )
    } else if (activeTab === 'PUBLISHED') {
      filtered = filtered.filter((job) => job.status === 'PUBLISHED')
    } else if (activeTab === 'REJECTED_CLOSED') {
      filtered = filtered.filter(
        (job) => job.status === 'REJECTED' || job.status === 'CLOSED'
      )
    }

    if (searchTerm.trim()) {
      const kw = searchTerm.toLowerCase()
      filtered = filtered.filter(
        (job) =>
          (job.title && job.title.toLowerCase().includes(kw)) ||
          (job.company?.name && job.company.name.toLowerCase().includes(kw)) ||
          (job.location && job.location.toLowerCase().includes(kw))
      )
    }

    if (categoryFilter) {
      filtered = filtered.filter((job) => job.category === categoryFilter)
    }

    setTotalElements(filtered.length)
    setTotalPages(Math.ceil(filtered.length / size) || 1)
    const start = page * size
    setJobs(filtered.slice(start, start + size))
  }, [allJobs, activeTab, searchTerm, categoryFilter, page, size])

  const counts = {
    all: allJobs.length,
    pending: allJobs.filter((j) => j.status === 'PENDING_APPROVAL' || j.status === 'DRAFT').length,
    published: allJobs.filter((j) => j.status === 'PUBLISHED').length,
    rejectedClosed: allJobs.filter((j) => j.status === 'REJECTED' || j.status === 'CLOSED').length,
  }

  const handleApproveJob = async (jobId) => {
    try {
      await adminApi.approveJob(jobId)
      showToastNotification('Đã phê duyệt tin tuyển dụng thành công!', 'success')
      fetchJobs()
    } catch (error) {
      console.error('Lỗi khi phê duyệt tin tuyển dụng:', error)
      showToastNotification(error.response?.data?.message || 'Phê duyệt thất bại!', 'error')
    }
  }

  const handleOpenRejectModal = (job) => {
    setSelectedJob(job)
    setRejectReason('')
    setShowRejectModal(true)
  }

  const handleConfirmReject = async () => {
    if (!rejectReason.trim()) {
      showToastNotification('Vui lòng nhập lý do từ chối!', 'warning')
      return
    }
    setRejecting(true)
    try {
      await adminApi.rejectJob(selectedJob.id, rejectReason.trim())
      showToastNotification('Đã từ chối bài đăng!', 'success')
      setShowRejectModal(false)
      setSelectedJob(null)
      fetchJobs()
    } catch (error) {
      console.error('Lỗi khi từ chối tin tuyển dụng:', error)
      showToastNotification(error.response?.data?.message || 'Từ chối thất bại!', 'error')
    } finally {
      setRejecting(false)
    }
  }

  const handleOpenDeleteModal = (job) => {
    setJobToDelete(job)
    setShowDeleteModal(true)
  }

  const handleConfirmDelete = async () => {
    if (!jobToDelete) return
    setDeleting(true)
    try {
      await adminApi.deleteJob(jobToDelete.id)
      showToastNotification(`Đã xóa tin tuyển dụng "${jobToDelete.title}" thành công!`, 'success')
      setShowDeleteModal(false)
      setJobToDelete(null)
      fetchJobs()
    } catch (error) {
      console.error('Lỗi khi xóa bài đăng:', error)
      showToastNotification(error.response?.data?.message || 'Không thể xóa bài đăng!', 'error')
    } finally {
      setDeleting(false)
    }
  }

  const renderStatusBadge = (status) => {
    switch (status) {
      case 'PUBLISHED':
        return (
          <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
            Đã xuất bản
          </span>
        )
      case 'PENDING_APPROVAL':
      case 'DRAFT':
        return (
          <span className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
            Chờ duyệt
          </span>
        )
      case 'REJECTED':
        return (
          <span className="inline-flex rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-800">
            Từ chối
          </span>
        )
      case 'CLOSED':
        return (
          <span className="inline-flex rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
            Đã đóng
          </span>
        )
      default:
        return (
          <span className="inline-flex rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700">
            {status}
          </span>
        )
    }
  }

  return (
    <div className="space-y-6">
      {toast.show && (
        <div
          className={`fixed top-5 right-5 z-50 rounded-xl px-4 py-3 font-medium text-white shadow-lg transition-all ${
            toast.type === 'error'
              ? 'bg-rose-600'
              : toast.type === 'warning'
              ? 'bg-amber-600'
              : 'bg-jade-700'
          }`}
        >
          {toast.message}
        </div>
      )}

      <PageHeader
        eyebrow="Quản trị hệ thống"
        title="Quản lý Tin tuyển dụng"
        description="Quản lý, kiểm duyệt bài đăng tuyển dụng và theo dõi danh sách tin đăng trên toàn bộ hệ thống."
        action={
          <button onClick={fetchJobs} className="btn-secondary py-2.5">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Làm mới
          </button>
        }
      />

      <div className="card p-4 space-y-4">
        <div className="flex border-b border-[#e1e5de] text-sm font-semibold text-muted overflow-x-auto">
          <button
            onClick={() => {
              setActiveTab('ALL')
              setPage(0)
            }}
            className={`px-4 py-2.5 border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'ALL'
                ? 'border-jade-700 text-jade-800 font-bold'
                : 'border-transparent hover:text-ink'
            }`}
          >
            Tất cả tin ({counts.all})
          </button>
          <button
            onClick={() => {
              setActiveTab('PENDING')
              setPage(0)
            }}
            className={`px-4 py-2.5 border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'PENDING'
                ? 'border-jade-700 text-jade-800 font-bold'
                : 'border-transparent hover:text-ink'
            }`}
          >
            Chờ duyệt ({counts.pending})
          </button>
          <button
            onClick={() => {
              setActiveTab('PUBLISHED')
              setPage(0)
            }}
            className={`px-4 py-2.5 border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'PUBLISHED'
                ? 'border-jade-700 text-jade-800 font-bold'
                : 'border-transparent hover:text-ink'
            }`}
          >
            Đã xuất bản ({counts.published})
          </button>
          <button
            onClick={() => {
              setActiveTab('REJECTED_CLOSED')
              setPage(0)
            }}
            className={`px-4 py-2.5 border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'REJECTED_CLOSED'
                ? 'border-jade-700 text-jade-800 font-bold'
                : 'border-transparent hover:text-ink'
            }`}
          >
            Từ chối / Đóng ({counts.rejectedClosed})
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="relative md:col-span-2">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              placeholder="Tìm theo tiêu đề, công ty, địa điểm..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value)
                setPage(0)
              }}
              className="input pl-10 py-2.5 text-sm"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value)
                setPage(0)
              }}
              className="input pl-10 py-2.5 text-sm bg-white"
            >
              <option value="">Tất cả ngành nghề</option>
              <option value="INFORMATION_TECHNOLOGY">Công nghệ thông tin</option>
              <option value="BUSINESS">Kinh doanh</option>
              <option value="MARKETING">Marketing</option>
              <option value="FINANCE">Tài chính</option>
              <option value="DESIGN">Thiết kế</option>
              <option value="HUMAN_RESOURCES">Nhân sự</option>
              <option value="OTHER">Khác</option>
            </select>
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#e1e5de] bg-[#fafbf9] font-semibold text-ink">
              <tr>
                <th className="p-4">STT</th>
                <th className="p-4">Tin tuyển dụng</th>
                <th className="p-4">Doanh nghiệp</th>
                <th className="p-4">Mức lương / Địa điểm</th>
                <th className="p-4">Trạng thái</th>
                <th className="p-4 text-center">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf0eb] text-muted">
              {loading ? (
                <tr>
                  <td colSpan="6" className="p-12 text-center">
                    <div className="flex items-center justify-center gap-2 text-jade-700 font-medium">
                      <RefreshCw className="h-5 w-5 animate-spin" />
                      <span>Đang tải danh sách bài đăng...</span>
                    </div>
                  </td>
                </tr>
              ) : jobs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-12 text-center">
                    Không tìm thấy bài đăng tuyển dụng nào.
                  </td>
                </tr>
              ) : (
                jobs.map((job, index) => {
                  const companyName = job.company?.name || 'N/A'
                  const salary =
                    job.minSalary && job.maxSalary
                      ? `${job.minSalary.toLocaleString('vi-VN')} - ${job.maxSalary.toLocaleString('vi-VN')} đ`
                      : 'Thỏa thuận'
                  return (
                    <tr key={job.id || index} className="transition-colors hover:bg-jade-50/50">
                      <td className="p-4 font-medium text-ink">{page * size + index + 1}</td>
                      <td className="p-4 max-w-xs">
                        <div className="font-semibold text-ink truncate" title={job.title}>
                          {job.title}
                        </div>
                        <div className="text-xs text-muted mt-0.5">
                          Hạn nộp: {job.deadline || 'Không giới hạn'}
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1.5 text-xs text-ink font-medium">
                          <Building2 className="h-3.5 w-3.5 text-jade-700 shrink-0" />
                          <span>{companyName}</span>
                        </div>
                      </td>
                      <td className="p-4 text-xs">
                        <div className="font-semibold text-ink">{salary}</div>
                        <div className="flex items-center gap-1 text-muted mt-0.5">
                          <MapPin className="h-3 w-3" />
                          <span>{job.location || 'N/A'}</span>
                        </div>
                      </td>
                      <td className="p-4">{renderStatusBadge(job.status)}</td>
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedJob(job)
                              setShowDetailModal(true)
                            }}
                            title="Xem chi tiết"
                            className="rounded-lg p-2 text-muted hover:bg-jade-100 hover:text-ink"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {(job.status === 'PENDING_APPROVAL' || job.status === 'DRAFT') && (
                            <>
                              <button
                                onClick={() => handleApproveJob(job.id)}
                                title="Duyệt bài đăng"
                                className="rounded-lg p-2 text-emerald-700 hover:bg-emerald-50"
                              >
                                <CheckCircle className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleOpenRejectModal(job)}
                                title="Từ chối bài đăng"
                                className="rounded-lg p-2 text-amber-700 hover:bg-amber-50"
                              >
                                <XCircle className="h-4 w-4" />
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => handleOpenDeleteModal(job)}
                            title="Xóa bài đăng"
                            className="rounded-lg p-2 text-rose-700 hover:bg-rose-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-[#e1e5de] px-6 py-4 text-sm">
            <div className="text-muted">
              Hiển thị <span className="font-semibold text-ink">{jobs.length}</span> trên{' '}
              <span className="font-semibold text-ink">{totalElements}</span> tin tuyển dụng
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={page === 0}
                onClick={() => setPage((prev) => Math.max(0, prev - 1))}
                className="btn-secondary py-1.5 px-3 text-xs disabled:opacity-50"
              >
                Trước
              </button>
              <span className="text-xs font-semibold text-ink">
                Trang {page + 1} / {totalPages}
              </span>
              <button
                disabled={page >= totalPages - 1}
                onClick={() => setPage((prev) => Math.min(totalPages - 1, prev + 1))}
                className="btn-secondary py-1.5 px-3 text-xs disabled:opacity-50"
              >
                Sau
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal Xóa tin tuyển dụng */}
      {showDeleteModal && jobToDelete && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#e1e5de] bg-white p-6 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-700 mb-4">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-rose-50">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-ink">Xác nhận xóa bài đăng</h3>
                <p className="text-xs text-muted">Hành động này không thể hoàn tác!</p>
              </div>
            </div>
            <p className="text-sm text-muted mb-6 leading-relaxed">
              Bạn có chắc chắn muốn xóa tin tuyển dụng{' '}
              <strong className="text-ink font-semibold">"{jobToDelete.title}"</strong> của công ty{' '}
              <strong className="text-ink font-semibold">
                "{jobToDelete.company?.name || 'N/A'}"
              </strong>{' '}
              khỏi hệ thống?
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false)
                  setJobToDelete(null)
                }}
                disabled={deleting}
                className="btn-secondary py-2 text-sm"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="rounded-lg bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-800"
              >
                {deleting ? 'Đang xóa...' : 'Xác nhận Xóa'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Từ chối tin tuyển dụng */}
      {showRejectModal && selectedJob && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#e1e5de] bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-ink mb-1">Từ chối bài đăng tuyển dụng</h3>
            <p className="text-xs text-muted mb-4">
              Bài đăng: <strong className="text-ink">{selectedJob.title}</strong>
            </p>
            <textarea
              rows="4"
              placeholder="Nhập lý do từ chối..."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="input text-sm mb-4"
            />
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowRejectModal(false)
                  setSelectedJob(null)
                }}
                disabled={rejecting}
                className="btn-secondary py-2 text-sm"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                disabled={rejecting}
                className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800"
              >
                {rejecting ? 'Đang xử lý...' : 'Gửi từ chối'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Chi tiết tin tuyển dụng */}
      {showDetailModal && selectedJob && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-2xl rounded-2xl border border-[#e1e5de] bg-white p-6 shadow-2xl my-8">
            <div className="flex items-center justify-between mb-4 border-b border-[#edf0eb] pb-3">
              <div>
                <h3 className="text-lg font-bold text-ink">{selectedJob.title}</h3>
                <p className="text-xs text-muted">
                  Công ty: {selectedJob.company?.name || 'Chưa cập nhật'}
                </p>
              </div>
              <button
                onClick={() => {
                  setShowDetailModal(false)
                  setSelectedJob(null)
                }}
                className="text-muted hover:text-ink"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4 text-sm max-h-[60vh] overflow-y-auto pr-2">
              <div className="grid grid-cols-2 gap-3 bg-[#fafbf9] p-3 rounded-xl border border-[#edf0eb]">
                <div>
                  <span className="text-xs text-muted block">Mức lương</span>
                  <span className="font-semibold text-ink">
                    {selectedJob.minSalary && selectedJob.maxSalary
                      ? `${selectedJob.minSalary.toLocaleString('vi-VN')} - ${selectedJob.maxSalary.toLocaleString('vi-VN')} đ`
                      : 'Thỏa thuận'}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-muted block">Địa điểm</span>
                  <span className="font-semibold text-ink">{selectedJob.location || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-xs text-muted block">Hình thức</span>
                  <span className="font-semibold text-ink">{selectedJob.jobType || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-xs text-muted block">Cấp bậc</span>
                  <span className="font-semibold text-ink">{selectedJob.level || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-xs text-muted block">Ngành nghề</span>
                  <span className="font-semibold text-ink">{selectedJob.category || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-xs text-muted block">Hạn nộp</span>
                  <span className="font-semibold text-ink">{selectedJob.deadline || 'Chưa đặt'}</span>
                </div>
              </div>

              {selectedJob.skills && selectedJob.skills.length > 0 && (
                <div>
                  <strong className="text-ink block mb-1">Kỹ năng yêu cầu:</strong>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedJob.skills.map((skill, i) => (
                      <span
                        key={i}
                        className="rounded-lg bg-jade-50 px-2.5 py-1 text-xs font-semibold text-jade-800"
                      >
                        {typeof skill === 'string' ? skill : skill.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <strong className="text-ink block mb-1">Mô tả công việc:</strong>
                <p className="rounded-xl border border-[#e1e5de] bg-[#fafbf9] p-3 text-xs leading-5 text-muted whitespace-pre-line">
                  {selectedJob.description || 'Chưa có mô tả.'}
                </p>
              </div>

              {selectedJob.requirements && (
                <div>
                  <strong className="text-ink block mb-1">Yêu cầu ứng viên:</strong>
                  <p className="rounded-xl border border-[#e1e5de] bg-[#fafbf9] p-3 text-xs leading-5 text-muted whitespace-pre-line">
                    {selectedJob.requirements}
                  </p>
                </div>
              )}

              {selectedJob.benefits && (
                <div>
                  <strong className="text-ink block mb-1">Quyền lợi:</strong>
                  <p className="rounded-xl border border-[#e1e5de] bg-[#fafbf9] p-3 text-xs leading-5 text-muted whitespace-pre-line">
                    {selectedJob.benefits}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t border-[#edf0eb] pt-3">
              <button
                onClick={() => {
                  setShowDetailModal(false)
                  setSelectedJob(null)
                }}
                className="btn-secondary py-2 text-sm"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Jobs