import DashboardDialog from '../../components/DashboardDialog'
import DeleteDialog from './DeleteDialog'
import React, { useState, useEffect, useCallback } from 'react';
import {
  Search, CheckCircle, XCircle, Trash2, Eye,
  Building2, MapPin, Globe, Users, Briefcase, AlertCircle,
  RefreshCw, X, ExternalLink
} from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import StatusBadge from '../../components/StatusBadge';
import api from '../../services/api';
import Pagination from '../../components/Pagination';

const Companies = () => {
  // State quản lý dữ liệu & phân trang
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Bộ lọc
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  // State Modal Chi tiết
  const [selectedCompany, setSelectedCompany] = useState(null);

  // State Modal Từ chối
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectTargetId, setRejectTargetId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  // State Modal Xóa
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);

  // State xử lý loading
  const [actionLoading, setActionLoading] = useState(false);
  const [notification, setNotification] = useState(null);

  const showToast = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  // Gọi API lấy danh sách doanh nghiệp
  const fetchCompanies = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page: page,
        size: 10,
      };
      if (keyword.trim()) params.keyword = keyword.trim();
      if (statusFilter !== 'ALL') params.status = statusFilter;

      const response = await api.get('/admin/companies', { params });
      const responseData = response.data?.data?.content
        ? response.data.data
        : response.data?.data?.data || response.data?.data || response.data;

      if (responseData && responseData.content) {
        setCompanies(responseData.content);
        const total = Number(responseData.totalElements ?? responseData.page?.totalElements ?? responseData.content.length);
        setTotalPages(Number(responseData.totalPages ?? responseData.page?.totalPages ?? (total > 0 ? Math.ceil(total / 10) : 0)));
        setTotalElements(total);
      } else if (Array.isArray(responseData)) {
        setCompanies(responseData);
        setTotalPages(1);
        setTotalElements(responseData.length);
      } else {
        setCompanies([]);
      }
    } catch (err) {
      console.error('Lỗi khi tải danh sách doanh nghiệp:', err);
      setError('Không thể tải danh sách doanh nghiệp. Vui lòng thử lại!');
    } finally {
      setLoading(false);
    }
  }, [page, keyword, statusFilter]);

  useEffect(() => {
    fetchCompanies();
  }, [fetchCompanies]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(0);
    fetchCompanies();
  };

  // 1. Phê duyệt doanh nghiệp
  const handleApprove = async (companyId) => {
    setActionLoading(true);
    try {
      await api.patch(`/admin/companies/${companyId}/approve`);
      showToast('Đã phê duyệt công ty thành công!');
      fetchCompanies();
      if (selectedCompany && selectedCompany.id === companyId) {
        setSelectedCompany((prev) => ({ ...prev, status: 'APPROVED' }));
      }
    } catch (err) {
      console.error('Lỗi phê duyệt công ty:', err);
      showToast(err.response?.data?.message || 'Không thể phê duyệt công ty', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  // 2. Từ chối xác minh doanh nghiệp
  const openRejectModal = (companyId) => {
    setRejectTargetId(companyId);
    setRejectReason('');
    setRejectModalOpen(true);
  };

  const handleConfirmReject = async () => {
    if (!rejectTargetId) return;
    setActionLoading(true);
    try {
      await api.patch(`/admin/companies/${rejectTargetId}/reject`, null, {
        params: { reason: rejectReason },
      });
      showToast('Đã từ chối hồ sơ doanh nghiệp!');
      setRejectModalOpen(false);
      setRejectTargetId(null);
      fetchCompanies();
      if (selectedCompany && selectedCompany.id === rejectTargetId) {
        setSelectedCompany((prev) => ({ ...prev, status: 'REJECTED' }));
      }
    } catch (err) {
      console.error('Lỗi từ chối công ty:', err);
      showToast(err.response?.data?.message || 'Không thể từ chối hồ sơ công ty', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  // 3. Xóa doanh nghiệp
  const openDeleteModal = (companyId) => {
    setDeleteTargetId(companyId);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTargetId) return;
    setActionLoading(true);
    try {
      await api.delete(`/admin/companies/${deleteTargetId}`);
      showToast('Đã xóa doanh nghiệp thành công!');
      setDeleteModalOpen(false);
      if (selectedCompany && selectedCompany.id === deleteTargetId) {
        setSelectedCompany(null);
      }
      setDeleteTargetId(null);
      fetchCompanies();
    } catch (err) {
      console.error('Lỗi xóa doanh nghiệp:', err);
      showToast(err.response?.data?.message || 'Không thể xóa công ty', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const renderStatusBadge = (status) => (
    <StatusBadge status={status || 'PENDING'} label={status === 'APPROVED' ? 'Đã xác minh' : status === 'PENDING' ? 'Chờ duyệt' : undefined} />
  );

  return (
    <div className="admin-page workspace-page">
      {/* Toast Notification */}
      {notification && (
        <div className="admin-feedback admin-toast" role={notification.type === 'error' ? 'alert' : 'status'}>
          {notification.message}
        </div>
      )}

      <PageHeader
        eyebrow="Quản trị hệ thống"
        title="Quản lý doanh nghiệp"
        description={`Xác minh hồ sơ đối tác tuyển dụng · ${totalElements.toLocaleString('vi-VN')} doanh nghiệp`}
        action={<button type="button" onClick={fetchCompanies} disabled={loading} className="btn-secondary">
          <RefreshCw size={16} aria-hidden="true" /> Làm mới
        </button>}
      />

      {/* Tìm kiếm & Bộ lọc */}
      <div className="card admin-filterbar">
        <form onSubmit={handleSearchSubmit} role="search" className="admin-search">
          <label className="admin-search">
            <span className="admin-field-label">Tìm doanh nghiệp</span>
            <span className="relative block">
              <Search size={16} className="admin-search-icon" aria-hidden="true" />
              <input className="input" placeholder="Tên công ty hoặc địa chỉ" value={keyword}
                onChange={(e) => setKeyword(e.target.value)} />
            </span>
          </label>
        </form>

        <div className="admin-filters" role="group" aria-label="Trạng thái">
          {[
            { id: 'ALL', label: 'Tất cả' },
            { id: 'PENDING', label: 'Chờ duyệt' },
            { id: 'APPROVED', label: 'Đã xác minh' },
            { id: 'REJECTED', label: 'Từ chối' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setStatusFilter(tab.id);
                setPage(0);
              }}
              className="admin-filter"
              aria-pressed={statusFilter === tab.id}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bảng Doanh nghiệp */}
      <div className="card admin-table-frame overflow-hidden">
        {loading ? (
          <div className="admin-state" role="status">
            <RefreshCw className="w-5 h-5 text-jade-700 animate-spin mx-auto mb-3" />
            <p className="text-sm text-slate-500">Đang tải danh sách doanh nghiệp...</p>
          </div>
        ) : error ? (
          <div className="admin-state">
            <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
            <p role="alert" className="mb-3 font-medium text-rose-700">{error}</p>
            <button
              onClick={fetchCompanies}
              className="btn-primary"
            >
              Thử lại
            </button>
          </div>
        ) : companies.length === 0 ? (
          <div className="admin-state">
            <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-900">Không tìm thấy doanh nghiệp nào</h3>
            <p className="text-sm text-slate-500 mt-1">Thử điều chỉnh từ khóa hoặc bộ lọc trạng thái.</p>
          </div>
        ) : (
          <>
            <p className="admin-table-hint">Cuộn ngang để xem thêm cột và thao tác.</p>
            <div className="dashboard-scroll" tabIndex={0} role="region" aria-label="Danh sách doanh nghiệp">
              <table role="table" className="admin-table w-full min-w-[700px] text-left">
                <thead role="rowgroup">
                  <tr role="row" className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    <th role="columnheader" scope="col" className="py-4 px-6">Doanh nghiệp</th>
                    <th role="columnheader" scope="col" className="py-4 px-6">Quy mô & Địa chỉ</th>
                    <th role="columnheader" scope="col" className="py-4 px-6">Tin đang mở</th>
                    <th role="columnheader" scope="col" className="py-4 px-6">Trạng thái</th>
                    <th role="columnheader" scope="col" className="py-4 px-6 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody role="rowgroup" className="divide-y divide-slate-200 text-sm">
                  {companies.map((company) => (
                    <tr role="row" key={company.id} className="hover:bg-slate-50/80 transition-colors">
                      <th role="rowheader" scope="row" data-primary className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          {company.logoUrl ? (
                            <img src={company.logoUrl} alt={company.name} className="w-10 h-10 rounded-xl object-cover border border-slate-200" />
                          ) : (
                            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 font-bold text-sm">
                              <Building2 className="w-5 h-5" />
                            </div>
                          )}
                          <div>
                            <button
                              type="button"
                              onClick={() => setSelectedCompany(company)}
                              className="text-left font-semibold text-slate-900 hover:text-emerald-600 transition-colors"
                            >
                              {company.name}
                            </button>
                            {company.website && (
                              <a
                                href={company.website.startsWith('http') ? company.website : `https://${company.website}`}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs text-slate-400 hover:text-emerald-500 flex items-center gap-1 mt-0.5"
                              >
                                <Globe className="w-3 h-3" />
                                {company.website}
                                <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            )}
                          </div>
                        </div>
                      </th>
                      <td role="cell" className="py-4 px-6">
                        <span className="admin-cell-label" aria-hidden="true">Quy mô và địa chỉ</span>
                        <div><div className="flex items-center gap-1 text-slate-700 font-medium">
                          <Users className="w-3.5 h-3.5 text-slate-400 mr-1" />
                          {company.companySize || 'Chưa cập nhật'}
                        </div>
                        <div className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {company.address || 'N/A'}
                        </div></div>
                      </td>
                      <td role="cell" className="py-4 px-6 whitespace-nowrap">
                        <span className="admin-cell-label" aria-hidden="true">Tin đang mở</span>
                        <div><span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700">
                          <Briefcase className="w-3.5 h-3.5 text-emerald-600" />
                          {company.openJobs || 0} tin đăng
                        </span></div>
                      </td>
                      <td role="cell" className="py-4 px-6 whitespace-nowrap">
                        <span className="admin-cell-label" aria-hidden="true">Trạng thái</span>
                        <div>{renderStatusBadge(company.status)}</div>
                      </td>
                      <td role="cell" className="py-4 px-6 text-right whitespace-nowrap">
                        <span className="admin-cell-label" aria-hidden="true">Thao tác</span>
                        <div><div className="admin-row-actions flex items-center justify-end gap-1">
                          <button
                            onClick={() => setSelectedCompany(company)}
                            title="Xem chi tiết"
                            aria-label="Xem chi tiết"
                            className="admin-icon-action"
                          >
                            <Eye className="w-4 h-4" />
                            <span className="admin-action-label" aria-hidden="true">Chi tiết</span>
                          </button>
                          {company.status !== 'APPROVED' && (
                            <button
                              onClick={() => handleApprove(company.id)}
                              disabled={actionLoading}
                              title="Xác minh công ty"
                              aria-label="Xác minh công ty"
                              className="admin-icon-action" data-action="approve"
                            >
                              <CheckCircle className="w-4 h-4" />
                              <span className="admin-action-label" aria-hidden="true">Xác minh</span>
                            </button>
                          )}
                          {company.status !== 'REJECTED' && (
                            <button
                              onClick={() => openRejectModal(company.id)}
                              disabled={actionLoading}
                              title="Từ chối xác minh"
                              aria-label="Từ chối xác minh"
                              className="admin-icon-action" data-action="reject"
                            >
                              <XCircle className="w-4 h-4" />
                              <span className="admin-action-label" aria-hidden="true">Từ chối</span>
                            </button>
                          )}
                          <button
                            onClick={() => openDeleteModal(company.id)}
                            disabled={actionLoading}
                            title="Xóa công ty"
                            aria-label="Xóa công ty"
                            className="admin-icon-action" data-action="delete"
                          >
                            <Trash2 className="w-4 h-4" />
                            <span className="admin-action-label" aria-hidden="true">Xóa</span>
                          </button>
                        </div></div>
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

      {/* Modal Chi tiết Doanh nghiệp */}
      {selectedCompany && (
        <DashboardDialog labelledBy="admin-company-title" onClose={() => setSelectedCompany(null)}>
          <div className="w-xl max-w-full">
            <div className="p-6 border-b border-slate-200 flex items-start justify-between">
              <div className="flex items-center gap-4">
                {selectedCompany.logoUrl ? (
                  <img src={selectedCompany.logoUrl} alt={selectedCompany.name} className="w-12 h-12 rounded-xl object-cover border border-slate-200" />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 font-bold text-lg">
                    <Building2 className="w-6 h-6" />
                  </div>
                )}
                <div>
                  <h3 id="admin-company-title" className="text-xl font-bold text-slate-900">{selectedCompany.name}</h3>
                  <div className="mt-1">{renderStatusBadge(selectedCompany.status)}</div>
                </div>
              </div>
              <button
                onClick={() => setSelectedCompany(null)}
                aria-label="Đóng"
                className="admin-icon-action"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto text-sm">
              <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <span className="text-xs text-slate-400 block">Quy mô</span>
                  <span className="font-semibold text-slate-800">{selectedCompany.companySize || 'Chưa cập nhật'}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-400 block">Website</span>
                  {selectedCompany.website ? (
                    <a href={selectedCompany.website.startsWith('http') ? selectedCompany.website : `https://${selectedCompany.website}`} target="_blank" rel="noreferrer" className="font-medium text-emerald-600 hover:underline flex items-center gap-1">
                      {selectedCompany.website} <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-slate-400">N/A</span>
                  )}
                </div>
                <div className="sm:col-span-2">
                  <span className="text-xs text-slate-400 block">Địa điểm trụ sở</span>
                  <span className="font-medium text-slate-800">{selectedCompany.address || 'Chưa thông báo'}</span>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-slate-900 mb-2">Giới thiệu doanh nghiệp:</h4>
                <div className="whitespace-pre-line text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-xl">
                  {selectedCompany.description || 'Chưa có thông tin giới thiệu.'}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 flex flex-wrap items-center justify-end gap-3 bg-slate-50">
              <button
                onClick={() => setSelectedCompany(null)}
                className="btn-secondary"
              >
                Đóng
              </button>
              {selectedCompany.status !== 'APPROVED' && (
                <button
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

      {/* Modal Nhập lý do từ chối */}
      {rejectModalOpen && (
        <DashboardDialog labelledBy="admin-company-reject-title" onClose={() => setRejectModalOpen(false)}>
          <div className="w-md max-w-full p-4 sm:p-6 space-y-4">
            <h3 id="admin-company-reject-title" className="text-lg font-bold text-slate-900 mb-2">Từ chối xác minh doanh nghiệp</h3>
            <p className="text-xs text-slate-500 mb-4">
              Vui lòng nhập lý do từ chối hồ sơ doanh nghiệp này.
            </p>
            <label className="admin-field-label block" htmlFor="admin-reject-reason">Lý do từ chối</label>
            <textarea
              rows={4}
              placeholder="VD: Không đủ thông tin xác minh tính hợp pháp của doanh nghiệp..."
              id="admin-reject-reason"
              data-initial-focus
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="input resize-y"
            />
            <div className="flex flex-wrap justify-end gap-3">
              <button
                onClick={() => setRejectModalOpen(false)}
                className="btn-secondary"
              >
                Hủy bỏ
              </button>
              <button
                onClick={handleConfirmReject}
                disabled={actionLoading}
                className="btn-primary"
              >
                {actionLoading ? 'Đang xử lý...' : 'Xác nhận từ chối'}
              </button>
            </div>
          </div>
        </DashboardDialog>
      )}

      {/* Modal Xác nhận xóa */}
      {deleteModalOpen && (
        <DeleteDialog title="Xóa doanh nghiệp"
          onClose={() => setDeleteModalOpen(false)} onConfirm={handleConfirmDelete} busy={actionLoading}
          error={notification?.type === 'error' ? notification.message : undefined}>
          Thao tác này sẽ xóa doanh nghiệp, các tin tuyển dụng và hồ sơ ứng tuyển liên quan.
        </DeleteDialog>
      )}
    </div>
  );
};

export default Companies;
