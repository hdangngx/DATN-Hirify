import {
  AlertCircle,
  Briefcase,
  Building2,
  CheckCircle,
  ExternalLink,
  Eye,
  Globe,
  MapPin,
  RefreshCw,
  Search,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import DashboardDialog from '../../components/DashboardDialog'
import EmptyState from '../../components/EmptyState'
import PageHeader from '../../components/PageHeader'
import Pagination from '../../components/Pagination'
import StatusBadge from '../../components/StatusBadge'
import api from '../../services/api'
import DeleteDialog from './DeleteDialog'
import './admin-p26c.css'

export default function Companies() {
  const [companies, setCompanies] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [keyword, setKeyword] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)

  const [selectedCompany, setSelectedCompany] = useState(null)
  const [rejectModalOpen, setRejectModalOpen] = useState(false)
  const [rejectTargetId, setRejectTargetId] = useState(null)
  const [rejectReason, setRejectReason] = useState('')

  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [deleteTargetId, setDeleteTargetId] = useState(null)

  const [actionLoading, setActionLoading] = useState(false)
  const [notification, setNotification] = useState(null)

  const showToast = (message, type = 'success') => {
    setNotification({ message, type })
    setTimeout(() => setNotification(null), 3000)
  }

  const fetchCompanies = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = { page, size: 10 }
      if (keyword.trim()) params.keyword = keyword.trim()
      if (statusFilter !== 'ALL') params.status = statusFilter

      const response = await api.get('/admin/companies', { params })
      const responseData = response.data?.data?.content
        ? response.data.data
        : response.data?.data?.data || response.data?.data || response.data

      if (responseData && responseData.content) {
        setCompanies(responseData.content)
        const total = Number(
          responseData.totalElements ??
            responseData.page?.totalElements ??
            responseData.content.length
        )
        setTotalPages(
          Number(
            responseData.totalPages ??
              responseData.page?.totalPages ??
              (total > 0 ? Math.ceil(total / 10) : 0)
          )
        )
        setTotalElements(total)
      } else if (Array.isArray(responseData)) {
        setCompanies(responseData)
        setTotalPages(1)
        setTotalElements(responseData.length)
      } else {
        setCompanies([])
      }
    } catch (err) {
      console.error('Lỗi khi tải danh sách doanh nghiệp:', err)
      setError('Không thể tải danh sách doanh nghiệp. Vui lòng thử lại!')
    } finally {
      setLoading(false)
    }
  }, [page, keyword, statusFilter])

  useEffect(() => {
    fetchCompanies()
  }, [fetchCompanies])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    setPage(0)
    fetchCompanies()
  }

  const handleApprove = async (companyId) => {
    setActionLoading(true)
    try {
      await api.patch(`/admin/companies/${companyId}/approve`)
      showToast('Đã phê duyệt công ty thành công!')
      fetchCompanies()
      if (selectedCompany && selectedCompany.id === companyId) {
        setSelectedCompany((prev) => ({ ...prev, status: 'APPROVED' }))
      }
    } catch (err) {
      console.error('Lỗi phê duyệt công ty:', err)
      showToast(err.response?.data?.message || 'Không thể phê duyệt công ty', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const openRejectModal = (companyId) => {
    setRejectTargetId(companyId)
    setRejectReason('')
    setRejectModalOpen(true)
  }

  const handleConfirmReject = async () => {
    if (!rejectTargetId) return
    setActionLoading(true)
    try {
      await api.patch(`/admin/companies/${rejectTargetId}/reject`, null, {
        params: { reason: rejectReason },
      })
      showToast('Đã từ chối hồ sơ doanh nghiệp!')
      setRejectModalOpen(false)
      setRejectTargetId(null)
      fetchCompanies()
      if (selectedCompany && selectedCompany.id === rejectTargetId) {
        setSelectedCompany((prev) => ({ ...prev, status: 'REJECTED' }))
      }
    } catch (err) {
      console.error('Lỗi từ chối công ty:', err)
      showToast(err.response?.data?.message || 'Không thể từ chối hồ sơ công ty', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const openDeleteModal = (companyId) => {
    setDeleteTargetId(companyId)
    setDeleteModalOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!deleteTargetId) return
    setActionLoading(true)
    try {
      await api.delete(`/admin/companies/${deleteTargetId}`)
      showToast('Đã xóa doanh nghiệp thành công!')
      setDeleteModalOpen(false)
      if (selectedCompany && selectedCompany.id === deleteTargetId) {
        setSelectedCompany(null)
      }
      setDeleteTargetId(null)
      fetchCompanies()
    } catch (err) {
      console.error('Lỗi xóa doanh nghiệp:', err)
      showToast(err.response?.data?.message || 'Không thể xóa công ty', 'error')
    } finally {
      setActionLoading(false)
    }
  }

  const renderStatusBadge = (status) => (
    <StatusBadge
      status={status || 'PENDING'}
      label={
        status === 'APPROVED' ? 'Đã xác minh' : status === 'PENDING' ? 'Chờ duyệt' : undefined
      }
    />
  )

  return (
    <div className="admin-page p26c-admin workspace-page">
      {notification && (
        <div
          className="admin-feedback admin-toast"
          role={notification.type === 'error' ? 'alert' : 'status'}
        >
          {notification.message}
        </div>
      )}

      <PageHeader
        eyebrow="Xác minh đối tác"
        title="Quản lý doanh nghiệp"
        description={`Xác minh hồ sơ đối tác tuyển dụng · ${totalElements.toLocaleString('vi-VN')} doanh nghiệp`}
        action={
          <button
            type="button"
            onClick={fetchCompanies}
            disabled={loading}
            className="btn-secondary"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
            Làm mới
          </button>
        }
      />

      {/* Command Search & Tabs */}
      <div className="p26c-toolbar p26c-enter p26c-enter-1">
        <form onSubmit={handleSearchSubmit} role="search" className="p26c-search-box">
          <label htmlFor="admin-company-search" className="sr-only">
            Tìm doanh nghiệp
          </label>
          <Search size={15} className="p26c-search-icon" aria-hidden="true" />
          <input
            id="admin-company-search"
            type="search"
            className="input p26c-search-input"
            placeholder="Tên công ty hoặc địa chỉ..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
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
        </form>

        <div className="p26c-tabs" role="group" aria-label="Trạng thái doanh nghiệp">
          {[
            { id: 'ALL', label: 'Tất cả' },
            { id: 'PENDING', label: 'Chờ duyệt' },
            { id: 'APPROVED', label: 'Đã xác minh' },
            { id: 'REJECTED', label: 'Từ chối' },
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

      {/* Table */}
      <div className="p26c-panel admin-table-frame p26c-enter p26c-enter-2">
        {loading ? (
          <div className="space-y-3 p-5" role="status">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="p26c-skel h-14 w-full" />
            ))}
          </div>
        ) : error ? (
          <div className="admin-state">
            <AlertCircle className="mx-auto mb-3 h-9 w-9 text-[#b83a31]" aria-hidden="true" />
            <p role="alert" className="mb-3 font-medium text-[#9c312a]">
              {error}
            </p>
            <button type="button" onClick={fetchCompanies} className="btn-primary">
              Thử lại
            </button>
          </div>
        ) : companies.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="Không tìm thấy doanh nghiệp nào"
              description="Thử điều chỉnh từ khóa tìm kiếm hoặc bộ lọc trạng thái."
            />
          </div>
        ) : (
          <>
            <p className="admin-table-hint">Cuộn ngang để xem thêm cột và thao tác.</p>
            <div className="dashboard-scroll" tabIndex={0} role="region" aria-label="Danh sách doanh nghiệp">
              <table role="table" className="admin-table w-full min-w-[700px] text-left">
                <thead role="rowgroup">
                  <tr role="row">
                    <th role="columnheader" scope="col">Doanh nghiệp</th>
                    <th role="columnheader" scope="col">Quy mô &amp; Địa chỉ</th>
                    <th role="columnheader" scope="col">Tin đang mở</th>
                    <th role="columnheader" scope="col">Trạng thái</th>
                    <th role="columnheader" scope="col" className="text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  {companies.map((company) => (
                    <tr role="row" key={company.id}>
                      <th role="rowheader" scope="row" data-primary>
                        <div className="flex items-center gap-3">
                          {company.logoUrl ? (
                            <img
                              src={company.logoUrl}
                              alt={company.name}
                              className="h-10 w-10 shrink-0 rounded-xl border border-[#e1e6dc] object-cover"
                            />
                          ) : (
                            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#d4e1cf] bg-[#e4ede0] text-[#2f5235]">
                              <Building2 size={18} aria-hidden="true" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => setSelectedCompany(company)}
                              className="text-left font-semibold text-ink hover:text-jade-700 hover:underline"
                            >
                              {company.name}
                            </button>
                            {company.website && (
                              <a
                                href={
                                  company.website.startsWith('http')
                                    ? company.website
                                    : `https://${company.website}`
                                }
                                target="_blank"
                                rel="noreferrer"
                                className="mt-0.5 flex items-center gap-1 text-xs font-normal text-muted hover:text-jade-700"
                              >
                                <Globe size={12} aria-hidden="true" />
                                <span className="truncate">{company.website}</span>
                                <ExternalLink size={11} aria-hidden="true" />
                              </a>
                            )}
                          </div>
                        </div>
                      </th>
                      <td role="cell">
                        <span className="admin-cell-label" aria-hidden="true">
                          Quy mô và địa chỉ
                        </span>
                        <div>
                          <div className="flex items-center gap-1.5 font-medium text-ink">
                            <Users size={13} className="text-muted" aria-hidden="true" />
                            {company.companySize || 'Chưa cập nhật'}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                            <MapPin size={13} className="shrink-0" aria-hidden="true" />
                            {company.address || 'N/A'}
                          </div>
                        </div>
                      </td>
                      <td role="cell" className="whitespace-nowrap">
                        <span className="admin-cell-label" aria-hidden="true">Tin đang mở</span>
                        <div>
                          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce4d8] bg-[#f6f8f4] px-2.5 py-1 text-xs font-semibold text-ink tabular-nums">
                            <Briefcase size={13} className="text-jade-700" aria-hidden="true" />
                            {company.openJobs || 0} tin đăng
                          </span>
                        </div>
                      </td>
                      <td role="cell" className="whitespace-nowrap">
                        <span className="admin-cell-label" aria-hidden="true">Trạng thái</span>
                        <div>{renderStatusBadge(company.status)}</div>
                      </td>
                      <td role="cell" className="text-right whitespace-nowrap">
                        <span className="admin-cell-label" aria-hidden="true">Thao tác</span>
                        <div>
                          <div className="admin-row-actions flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setSelectedCompany(company)}
                              title="Xem chi tiết"
                              aria-label={`Xem chi tiết ${company.name}`}
                              className="admin-icon-action"
                            >
                              <Eye size={16} aria-hidden="true" />
                              <span className="admin-action-label" aria-hidden="true">Chi tiết</span>
                            </button>
                            {company.status !== 'APPROVED' && (
                              <button
                                type="button"
                                onClick={() => handleApprove(company.id)}
                                disabled={actionLoading}
                                title="Xác minh công ty"
                                aria-label={`Xác minh ${company.name}`}
                                className="admin-icon-action"
                                data-action="approve"
                              >
                                <CheckCircle size={16} aria-hidden="true" />
                                <span className="admin-action-label" aria-hidden="true">Xác minh</span>
                              </button>
                            )}
                            {company.status !== 'REJECTED' && (
                              <button
                                type="button"
                                onClick={() => openRejectModal(company.id)}
                                disabled={actionLoading}
                                title="Từ chối xác minh"
                                aria-label={`Từ chối ${company.name}`}
                                className="admin-icon-action"
                                data-action="reject"
                              >
                                <XCircle size={16} aria-hidden="true" />
                                <span className="admin-action-label" aria-hidden="true">Từ chối</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openDeleteModal(company.id)}
                              disabled={actionLoading}
                              title="Xóa công ty"
                              aria-label={`Xóa ${company.name}`}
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

      {/* Company Detail Modal */}
      {selectedCompany && (
        <DashboardDialog
          labelledBy="admin-company-title"
          onClose={() => setSelectedCompany(null)}
        >
          <div className="w-xl max-w-full overflow-hidden">
            <div className="flex items-start justify-between gap-4 border-b border-[#e5ebe1] bg-[#fafaf6] p-5 sm:p-6">
              <div className="flex items-center gap-3.5">
                {selectedCompany.logoUrl ? (
                  <img
                    src={selectedCompany.logoUrl}
                    alt={selectedCompany.name}
                    className="h-12 w-12 rounded-xl border border-[#e1e6dc] object-cover"
                  />
                ) : (
                  <div className="grid h-12 w-12 place-items-center rounded-xl border border-[#d4e1cf] bg-[#e4ede0] text-[#2f5235]">
                    <Building2 size={22} aria-hidden="true" />
                  </div>
                )}
                <div>
                  <h3 id="admin-company-title" className="text-xl font-bold text-ink">
                    {selectedCompany.name}
                  </h3>
                  <div className="mt-1">{renderStatusBadge(selectedCompany.status)}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCompany(null)}
                aria-label="Đóng"
                className="admin-icon-action"
              >
                <X size={19} aria-hidden="true" />
              </button>
            </div>

            <div className="max-h-[65vh] space-y-4 overflow-y-auto p-5 text-sm sm:p-6">
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#e5ebe1] bg-[#fafaf7] p-4 sm:grid-cols-2">
                <div>
                  <span className="block text-xs font-semibold text-muted">Quy mô</span>
                  <span className="mt-0.5 block font-semibold text-ink">
                    {selectedCompany.companySize || 'Chưa cập nhật'}
                  </span>
                </div>
                <div>
                  <span className="block text-xs font-semibold text-muted">Website</span>
                  {selectedCompany.website ? (
                    <a
                      href={
                        selectedCompany.website.startsWith('http')
                          ? selectedCompany.website
                          : `https://${selectedCompany.website}`
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="mt-0.5 inline-flex items-center gap-1 font-medium text-jade-700 hover:underline"
                    >
                      {selectedCompany.website}
                      <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="mt-0.5 block text-muted">N/A</span>
                  )}
                </div>
                <div className="sm:col-span-2">
                  <span className="block text-xs font-semibold text-muted">Địa điểm trụ sở</span>
                  <span className="mt-0.5 block font-medium text-ink">
                    {selectedCompany.address || 'Chưa thông báo'}
                  </span>
                </div>
              </div>

              <div>
                <h4 className="mb-1.5 text-xs font-bold uppercase tracking-wide text-muted">
                  Giới thiệu doanh nghiệp
                </h4>
                <div className="whitespace-pre-line rounded-xl border border-[#e5ebe1] bg-[#fafaf7] p-4 leading-relaxed text-ink">
                  {selectedCompany.description || 'Chưa có thông tin giới thiệu.'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#e5ebe1] bg-[#fafaf6] p-4 sm:px-6">
              <button
                type="button"
                onClick={() => setSelectedCompany(null)}
                className="btn-secondary"
              >
                Đóng
              </button>
              {selectedCompany.status !== 'REJECTED' && (
                <button
                  type="button"
                  onClick={() => openRejectModal(selectedCompany.id)}
                  disabled={actionLoading}
                  className="btn-danger"
                >
                  Từ chối
                </button>
              )}
              {selectedCompany.status !== 'APPROVED' && (
                <button
                  type="button"
                  onClick={() => handleApprove(selectedCompany.id)}
                  disabled={actionLoading}
                  className="btn-primary"
                >
                  Phê duyệt công ty
                </button>
              )}
            </div>
          </div>
        </DashboardDialog>
      )}

      {/* Reject Modal */}
      {rejectModalOpen && (
        <DashboardDialog
          labelledBy="admin-company-reject-title"
          onClose={() => setRejectModalOpen(false)}
        >
          <div className="w-md max-w-full overflow-hidden">
            <div className="border-b border-[#e5ebe1] bg-[#fafaf6] p-5 sm:p-6">
              <h3 id="admin-company-reject-title" className="text-lg font-bold text-ink">
                Từ chối xác minh doanh nghiệp
              </h3>
              <p className="mt-1 text-xs text-muted">
                Vui lòng nhập lý do từ chối hồ sơ doanh nghiệp này.
              </p>
            </div>
            <div className="space-y-4 p-5 sm:p-6">
              <div>
                <label className="label" htmlFor="admin-reject-reason">
                  Lý do từ chối
                </label>
                <textarea
                  rows={4}
                  placeholder="VD: Không đủ thông tin xác minh tính hợp pháp của doanh nghiệp..."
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

      {/* Delete Modal */}
      {deleteModalOpen && (
        <DeleteDialog
          title="Xóa doanh nghiệp"
          onClose={() => setDeleteModalOpen(false)}
          onConfirm={handleConfirmDelete}
          busy={actionLoading}
          error={notification?.type === 'error' ? notification.message : undefined}
        >
          Thao tác này sẽ xóa doanh nghiệp, các tin tuyển dụng và hồ sơ ứng tuyển liên quan.
        </DeleteDialog>
      )}
    </div>
  )
}
