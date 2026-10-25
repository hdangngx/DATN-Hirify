import React, { useState, useEffect, useCallback } from 'react';
import { 
  Search, Filter, CheckCircle, XCircle, Trash2, Eye, 
  Building2, MapPin, Globe, Users, Briefcase, AlertCircle, 
  RefreshCw, ChevronLeft, ChevronRight, X, ExternalLink
} from 'lucide-react';
import api from '../../services/api';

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
      
      // Response dạng ApiResponse<Page<CompanyPublicResponse>> hoặc ApiResponse<List>
      const responseData = response.data?.data || response.data;
      if (responseData && responseData.content) {
        setCompanies(responseData.content);
        setTotalPages(responseData.totalPages || 1);
        setTotalElements(responseData.totalElements || 0);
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
        setSelectedCompany(prev => ({ ...prev, status: 'APPROVED' }));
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
        params: { reason: rejectReason }
      });
      showToast('Đã từ chối hồ sơ doanh nghiệp!');
      setRejectModalOpen(false);
      setRejectTargetId(null);
      fetchCompanies();
      if (selectedCompany && selectedCompany.id === rejectTargetId) {
        setSelectedCompany(prev => ({ ...prev, status: 'REJECTED' }));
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

  // Status Badge Component
  const renderStatusBadge = (status) => {
    switch (status) {
      case 'APPROVED':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            <span className="w-1.5 h-1.5 mr-1.5 rounded-full bg-emerald-500"></span>
            Đã xác minh
          </span>
        );
      case 'PENDING':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            <span className="w-1.5 h-1.5 mr-1.5 rounded-full bg-amber-500 animate-pulse"></span>
            Chờ duyệt
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
            <span className="w-1.5 h-1.5 mr-1.5 rounded-full bg-rose-500"></span>
            Từ chối
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
            {status || 'PENDING'}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 p-6">
      {/* Toast Notification */}
      {notification && (
        <div className={`fixed top-4 right-4 z-50 p-4 rounded-xl shadow-lg border text-sm font-medium transition-all transform duration-300 ${
          notification.type === 'error'
            ? 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950 dark:border-rose-800 dark:text-rose-200'
            : 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950 dark:border-emerald-800 dark:text-emerald-200'
        }`}>
          {notification.message}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Building2 className="w-7 h-7 text-emerald-600 dark:text-emerald-400" />
            Quản lý doanh nghiệp
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Xác minh hồ sơ công ty và quản lý đối tác tuyển dụng trên hệ thống (Tổng: {totalElements} doanh nghiệp)
          </p>
        </div>
        <button
          onClick={fetchCompanies}
          disabled={loading}
          className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors shadow-sm disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin text-emerald-600' : ''}`} />
          Làm mới
        </button>
      </div>

      {/* Tìm kiếm & Bộ lọc */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4 md:space-y-0 md:flex md:items-center md:justify-between md:gap-4">
        <form onSubmit={handleSearchSubmit} className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm theo tên công ty, địa chỉ..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 text-slate-900 dark:text-white placeholder-slate-400"
          />
        </form>

        <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0">
          <Filter className="w-4 h-4 text-slate-400 shrink-0 ml-1" />
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider shrink-0 mr-1">
            Trạng thái:
          </span>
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
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                statusFilter === tab.id
                  ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-500/20'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bảng Doanh nghiệp */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <RefreshCw className="w-8 h-8 text-emerald-600 animate-spin mx-auto mb-3" />
            <p className="text-sm text-slate-500 dark:text-slate-400">Đang tải danh sách doanh nghiệp...</p>
          </div>
        ) : error ? (
          <div className="p-12 text-center">
            <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
            <p className="text-sm text-rose-600 font-medium mb-3">{error}</p>
            <button
              onClick={fetchCompanies}
              className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 transition-colors"
            >
              Thử lại
            </button>
          </div>
        ) : companies.length === 0 ? (
          <div className="p-12 text-center">
            <Building2 className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">Không tìm thấy doanh nghiệp nào</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Thử điều chỉnh từ khóa hoặc bộ lọc trạng thái.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  <th className="py-4 px-6">Doanh nghiệp</th>
                  <th className="py-4 px-6">Quy mô & Địa chỉ</th>
                  <th className="py-4 px-6">Tin đang mở</th>
                  <th className="py-4 px-6">Trạng thái</th>
                  <th className="py-4 px-6 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {companies.map((company) => (
                  <tr key={company.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                    {/* Tên & Website */}
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        {company.logoUrl ? (
                          <img src={company.logoUrl} alt={company.name} className="w-10 h-10 rounded-xl object-cover border border-slate-200 dark:border-slate-700" />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400 font-bold text-sm">
                            <Building2 className="w-5 h-5" />
                          </div>
                        )}
                        <div>
                          <div
                            onClick={() => setSelectedCompany(company)}
                            className="font-semibold text-slate-900 dark:text-white hover:text-emerald-600 transition-colors cursor-pointer"
                          >
                            {company.name}
                          </div>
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
                    </td>

                    {/* Quy mô & Địa chỉ */}
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-1 text-slate-700 dark:text-slate-300 font-medium">
                        <Users className="w-3.5 h-3.5 text-slate-400 mr-1" />
                        {company.companySize || 'Chưa cập nhật'}
                      </div>
                      <div className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {company.address || 'N/A'}
                      </div>
                    </td>

                    {/* Số tin tuyển dụng đang mở */}
                    <td className="py-4 px-6 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        <Briefcase className="w-3.5 h-3.5 text-emerald-600" />
                        {company.openJobs || 0} tin đăng
                      </span>
                    </td>

                    {/* Trạng thái xác minh */}
                    <td className="py-4 px-6 whitespace-nowrap">
                      {renderStatusBadge(company.status)}
                    </td>

                    {/* Nút thao tác */}
                    <td className="py-4 px-6 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setSelectedCompany(company)}
                          title="Xem chi tiết"
                          className="p-2 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {company.status !== 'APPROVED' && (
                          <button
                            onClick={() => handleApprove(company.id)}
                            disabled={actionLoading}
                            title="Xác minh công ty"
                            className="p-2 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-colors disabled:opacity-50"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>
                        )}

                        {company.status !== 'REJECTED' && (
                          <button
                            onClick={() => openRejectModal(company.id)}
                            disabled={actionLoading}
                            title="Từ chối xác minh"
                            className="p-2 rounded-lg text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/50 transition-colors disabled:opacity-50"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        )}

                        <button
                          onClick={() => openDeleteModal(company.id)}
                          disabled={actionLoading}
                          title="Xóa công ty"
                          className="p-2 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors disabled:opacity-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Phân trang */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/30">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Trang <span className="font-semibold text-slate-900 dark:text-white">{page + 1}</span> / {totalPages} (Tổng số {totalElements} kết quả)
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0 || loading}
                className="p-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1 || loading}
                className="p-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal Chi tiết Doanh nghiệp */}
      {selectedCompany && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden my-8">
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between">
              <div className="flex items-center gap-4">
                {selectedCompany.logoUrl ? (
                  <img src={selectedCompany.logoUrl} alt={selectedCompany.name} className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700" />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-600 font-bold text-lg">
                    <Building2 className="w-6 h-6" />
                  </div>
                )}
                <div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white">{selectedCompany.name}</h3>
                  <div className="mt-1">{renderStatusBadge(selectedCompany.status)}</div>
                </div>
              </div>
              <button
                onClick={() => setSelectedCompany(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto text-sm">
              <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-800">
                <div>
                  <span className="text-xs text-slate-400 block">Quy mô</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedCompany.companySize || 'Chưa cập nhật'}</span>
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
                <div className="col-span-2">
                  <span className="text-xs text-slate-400 block">Địa điểm trụ sở</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">{selectedCompany.address || 'Chưa thông báo'}</span>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-slate-900 dark:text-white mb-2">Giới thiệu doanh nghiệp:</h4>
                <div className="whitespace-pre-line text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/30 p-4 rounded-xl">
                  {selectedCompany.description || 'Chưa có thông tin giới thiệu.'}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3 bg-slate-50/50 dark:bg-slate-800/50">
              <button
                onClick={() => setSelectedCompany(null)}
                className="px-4 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100"
              >
                Đóng
              </button>
              {selectedCompany.status !== 'APPROVED' && (
                <button
                  onClick={() => handleApprove(selectedCompany.id)}
                  disabled={actionLoading}
                  className="px-4 py-2 text-xs font-medium rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm"
                >
                  Phê duyệt công ty
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Nhập lý do từ chối */}
      {rejectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl p-6">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Từ chối xác minh doanh nghiệp</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Vui lòng nhập lý do từ chối hồ sơ doanh nghiệp này.
            </p>
            <textarea
              rows={4}
              placeholder="VD: Không đủ thông tin xác minh tính hợp pháp của doanh nghiệp..."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="w-full p-3 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 text-slate-900 dark:text-white placeholder-slate-400 mb-4"
            />
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setRejectModalOpen(false)}
                className="px-4 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100"
              >
                Hủy bỏ
              </button>
              <button
                onClick={handleConfirmReject}
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-medium rounded-xl bg-amber-600 text-white hover:bg-amber-700 shadow-sm disabled:opacity-50"
              >
                {actionLoading ? 'Đang xử lý...' : 'Xác nhận từ chối'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Xác nhận xóa */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full border border-slate-200 dark:border-slate-800 shadow-2xl p-6 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">Xác nhận xóa doanh nghiệp?</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
              Lưu ý: Thao tác này sẽ đồng thời xóa toàn bộ các tin tuyển dụng và hồ sơ ứng tuyển liên quan tới công ty này.
            </p>
            <div className="flex justify-center gap-3">
              <button
                onClick={() => setDeleteModalOpen(false)}
                className="px-4 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100"
              >
                Hủy
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-medium rounded-xl bg-rose-600 text-white hover:bg-rose-700 shadow-sm disabled:opacity-50"
              >
                {actionLoading ? 'Đang xóa...' : 'Xóa vĩnh viễn'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Companies;