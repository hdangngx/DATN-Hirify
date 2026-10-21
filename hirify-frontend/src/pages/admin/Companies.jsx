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
  Mail,
  Phone,
  MapPin,
  Globe,
  Filter,
  RefreshCw,
  X,
} from 'lucide-react'

const Companies = () => {
  const [companies, setCompanies] = useState([])
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selectedCompany, setSelectedCompany] = useState(null)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [rejecting, setRejecting] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [companyToDelete, setCompanyToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [toast, setToast] = useState({ show: false, message: '', type: 'info' })

  const showToastNotification = (message, type = 'success') => {
    setToast({ show: true, message, type })
    setTimeout(() => setToast({ show: false, message: '', type: 'info' }), 4000)
  }

  const fetchCompanies = useCallback(async () => {
    setLoading(true)
    try {
      const params = {
        page,
        size,
        keyword: searchTerm.trim() || undefined,
        status: statusFilter || undefined,
      }
      const response = await adminApi.getCompanies(params)
      let pageObj = null
      if (response?.data?.data?.content) {
        pageObj = response.data.data
      } else if (response?.data?.content) {
        pageObj = response.data
      } else if (response?.content) {
        pageObj = response
      } else if (Array.isArray(response?.data?.data)) {
        setCompanies(response.data.data)
        setTotalPages(1)
        setTotalElements(response.data.data.length)
        return
      } else if (Array.isArray(response?.data)) {
        setCompanies(response.data)
        setTotalPages(1)
        setTotalElements(response.data.length)
        return
      } else if (Array.isArray(response)) {
        setCompanies(response)
        setTotalPages(1)
        setTotalElements(response.length)
        return
      }

      if (pageObj) {
        const content = pageObj.content || []
        setCompanies(content)
        setTotalPages(pageObj.totalPages ?? 1)
        setTotalElements(pageObj.totalElements ?? content.length)
      } else {
        setCompanies([])
        setTotalPages(0)
        setTotalElements(0)
      }
    } catch (error) {
      console.error('Lỗi khi tải danh sách công ty:', error)
      showToastNotification('Không thể tải danh sách doanh nghiệp. Vui lòng thử lại!', 'error')
      setCompanies([])
    } finally {
      setLoading(false)
    }
  }, [page, size, searchTerm, statusFilter])

  useEffect(() => {
    fetchCompanies()
  }, [fetchCompanies])

  const handleApproveCompany = async (companyId) => {
    try {
      await adminApi.approveCompany(companyId)
      showToastNotification('Đã phê duyệt doanh nghiệp thành công!', 'success')
      fetchCompanies()
    } catch (error) {
      console.error('Lỗi khi phê duyệt công ty:', error)
      showToastNotification(error.response?.data?.message || 'Phê duyệt thất bại!', 'error')
    }
  }

  const handleOpenRejectModal = (company) => {
    setSelectedCompany(company)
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
      await adminApi.rejectCompany(selectedCompany.id, rejectReason.trim())
      showToastNotification('Đã từ chối doanh nghiệp!', 'success')
      setShowRejectModal(false)
      setSelectedCompany(null)
      fetchCompanies()
    } catch (error) {
      console.error('Lỗi khi từ chối công ty:', error)
      showToastNotification(error.response?.data?.message || 'Từ chối thất bại!', 'error')
    } finally {
      setRejecting(false)
    }
  }

  const handleOpenDeleteModal = (company) => {
    setCompanyToDelete(company)
    setShowDeleteModal(true)
  }

  const handleConfirmDelete = async () => {
    if (!companyToDelete) return
    setDeleting(true)
    try {
      await adminApi.deleteCompany(companyToDelete.id)
      showToastNotification(
        `Đã xóa công ty "${companyToDelete.name || companyToDelete.companyName}" thành công!`,
        'success'
      )
      setShowDeleteModal(false)
      setCompanyToDelete(null)
      if (companies.length === 1 && page > 0) {
        setPage((prev) => prev - 1)
      } else {
        fetchCompanies()
      }
    } catch (error) {
      console.error('Lỗi khi xóa công ty:', error)
      showToastNotification(
        error.response?.data?.message || 'Không thể xóa doanh nghiệp này!',
        'error'
      )
    } finally {
      setDeleting(false)
    }
  }

  const renderStatusBadge = (status) => {
    switch (status) {
      case 'APPROVED':
      case 'ACTIVE':
      case 'PUBLISHED':
        return (
          <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
            Đã duyệt
          </span>
        )
      case 'PENDING':
      case 'PENDING_APPROVAL':
        return (
          <span className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
            Chờ duyệt
          </span>
        )
      case 'REJECTED':
        return (
          <span className="inline-flex rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-800">
            Đã từ chối
          </span>
        )
      default:
        return (
          <span className="inline-flex rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700">
            {status || 'Chờ duyệt'}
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
        title="Quản lý Doanh nghiệp"
        description="Quản lý thông tin, kiểm duyệt tài khoản đăng ký và giám sát danh sách công ty trên hệ thống."
        action={
          <button onClick={fetchCompanies} className="btn-secondary py-2.5">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Làm mới
          </button>
        }
      />

      <div className="card p-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="relative md:col-span-2">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              placeholder="Tìm theo tên công ty, email, số điện thoại..."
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
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setPage(0)
              }}
              className="input pl-10 py-2.5 text-sm bg-white"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="PENDING">Chờ duyệt</option>
              <option value="APPROVED">Đã duyệt</option>
              <option value="REJECTED">Đã từ chối</option>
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
                <th className="p-4">Doanh nghiệp</th>
                <th className="p-4">Liên hệ</th>
                <th className="p-4">Địa chỉ</th>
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
                      <span>Đang tải dữ liệu...</span>
                    </div>
                  </td>
                </tr>
              ) : companies.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-12 text-center">
                    Không tìm thấy doanh nghiệp nào phù hợp.
                  </td>
                </tr>
              ) : (
                companies.map((company, index) => {
                  const companyName = company.name || company.companyName || 'N/A'
                  const companyEmail = company.email || company.user?.email || 'N/A'
                  const companyPhone = company.phone || company.phoneNumber || 'N/A'
                  const companyAddress = company.address || company.location || 'N/A'
                  const companyStatus = company.status || company.companyStatus || 'PENDING'

                  return (
                    <tr key={company.id || index} className="transition-colors hover:bg-jade-50/50">
                      <td className="p-4 font-medium text-ink">{page * size + index + 1}</td>
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          {company.logoUrl || company.logo ? (
                            <img
                              src={company.logoUrl || company.logo}
                              alt={companyName}
                              className="h-10 w-10 rounded-xl border border-[#dde2d9] object-cover bg-white"
                            />
                          ) : (
                            <div className="grid h-10 w-10 place-items-center rounded-xl bg-jade-100 font-bold text-jade-800">
                              {companyName.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <div className="font-semibold text-ink">{companyName}</div>
                            {company.website && (
                              <a
                                href={
                                  company.website.startsWith('http')
                                    ? company.website
                                    : `https://${company.website}`
                                }
                                target="_blank"
                                rel="noreferrer"
                                className="mt-0.5 inline-flex items-center gap-1 text-xs text-jade-700 hover:underline"
                              >
                                <Globe className="h-3 w-3" />
                                {company.website}
                              </a>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="space-y-1 text-xs">
                          <div className="flex items-center gap-1.5 text-muted">
                            <Mail className="h-3.5 w-3.5" />
                            <span>{companyEmail}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-muted">
                            <Phone className="h-3.5 w-3.5" />
                            <span>{companyPhone}</span>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 max-w-xs truncate">
                        <div className="flex items-center gap-1.5 text-xs text-muted">
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{companyAddress}</span>
                        </div>
                      </td>
                      <td className="p-4">{renderStatusBadge(companyStatus)}</td>
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedCompany(company)
                              setShowDetailModal(true)
                            }}
                            title="Xem chi tiết"
                            className="rounded-lg p-2 text-muted hover:bg-jade-100 hover:text-ink"
                          >
                            <Eye className="h-4 w-4" />
                          </button>

                          {/* CHỈ HIỂN THỊ NÚT DUYỆT VÀ TỪ CHỐI KHI Ở TRẠNG THÁI CHỜ DUYỆT */}
                          {(companyStatus === 'PENDING' || companyStatus === 'PENDING_APPROVAL') && (
                            <>
                              <button
                                onClick={() => handleApproveCompany(company.id)}
                                title="Duyệt doanh nghiệp"
                                className="rounded-lg p-2 text-emerald-700 hover:bg-emerald-50"
                              >
                                <CheckCircle className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleOpenRejectModal(company)}
                                title="Từ chối doanh nghiệp"
                                className="rounded-lg p-2 text-amber-700 hover:bg-amber-50"
                              >
                                <XCircle className="h-4 w-4" />
                              </button>
                            </>
                          )}

                          {/* NÚT XÓA LUÔN HIỂN THỊ CHO TẤT CẢ TRẠNG THÁI */}
                          <button
                            onClick={() => handleOpenDeleteModal(company)}
                            title="Xóa doanh nghiệp"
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
              Hiển thị <span className="font-semibold text-ink">{companies.length}</span> trên{' '}
              <span className="font-semibold text-ink">{totalElements}</span> doanh nghiệp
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

      {/* Modal Xóa công ty */}
      {showDeleteModal && companyToDelete && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#e1e5de] bg-white p-6 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-700 mb-4">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-rose-50">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-ink">Xác nhận xóa doanh nghiệp</h3>
                <p className="text-xs text-muted">Hành động này không thể hoàn tác!</p>
              </div>
            </div>
            <p className="text-sm text-muted mb-6 leading-relaxed">
              Bạn có chắc chắn muốn xóa doanh nghiệp{' '}
              <strong className="text-ink font-semibold">
                "{companyToDelete.name || companyToDelete.companyName}"
              </strong>{' '}
              khỏi hệ thống?
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false)
                  setCompanyToDelete(null)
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

      {/* Modal Từ chối công ty */}
      {showRejectModal && selectedCompany && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#e1e5de] bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-ink mb-1">Từ chối duyệt doanh nghiệp</h3>
            <p className="text-xs text-muted mb-4">
              Doanh nghiệp: <strong className="text-ink">{selectedCompany.name || selectedCompany.companyName}</strong>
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
                onClick={() => {
                  setShowRejectModal(false)
                  setSelectedCompany(null)
                }}
                disabled={rejecting}
                className="btn-secondary py-2 text-sm"
              >
                Hủy
              </button>
              <button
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

      {/* Modal Chi tiết doanh nghiệp */}
      {showDetailModal && selectedCompany && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-[#e1e5de] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4 border-b border-[#edf0eb] pb-3">
              <h3 className="text-lg font-bold text-ink">Chi tiết Doanh nghiệp</h3>
              <button
                onClick={() => {
                  setShowDetailModal(false)
                  setSelectedCompany(null)
                }}
                className="text-muted hover:text-ink"
              >
                <X size={20} />
              </button>
            </div>
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-3">
                {selectedCompany.logoUrl || selectedCompany.logo ? (
                  <img
                    src={selectedCompany.logoUrl || selectedCompany.logo}
                    alt="Logo"
                    className="h-12 w-12 rounded-xl object-cover border border-[#e1e5de]"
                  />
                ) : (
                  <div className="grid h-12 w-12 place-items-center rounded-xl bg-jade-100 font-bold text-jade-800">
                    {(selectedCompany.name || selectedCompany.companyName || 'C').charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <h4 className="font-bold text-ink text-base">
                    {selectedCompany.name || selectedCompany.companyName}
                  </h4>
                  <p className="text-xs text-muted">Mã ID: #{selectedCompany.id}</p>
                </div>
              </div>
              <hr className="border-[#edf0eb]" />
              <div>
                <strong className="text-ink">Email:</strong> {selectedCompany.email || 'N/A'}
              </div>
              <div>
                <strong className="text-ink">Số điện thoại:</strong>{' '}
                {selectedCompany.phone || selectedCompany.phoneNumber || 'N/A'}
              </div>
              <div>
                <strong className="text-ink">Địa chỉ:</strong>{' '}
                {selectedCompany.address || selectedCompany.location || 'N/A'}
              </div>
              <div>
                <strong className="text-ink">Website:</strong> {selectedCompany.website || 'N/A'}
              </div>
              <div>
                <strong className="text-ink">Mô tả:</strong>
                <p className="mt-1 rounded-xl border border-[#e1e5de] bg-[#fafbf9] p-3 text-xs leading-5 text-muted whitespace-pre-line">
                  {selectedCompany.description || 'Chưa có mô tả.'}
                </p>
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <button
                onClick={() => {
                  setShowDetailModal(false)
                  setSelectedCompany(null)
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

export default Companies