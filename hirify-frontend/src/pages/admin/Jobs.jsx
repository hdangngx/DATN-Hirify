import React, { useState, useEffect, useCallback } from 'react';
import { 
  Search, Filter, CheckCircle, XCircle, Trash2, Eye, 
  Briefcase, MapPin, Building2, Calendar, DollarSign, 
  AlertCircle, RefreshCw, ChevronLeft, ChevronRight, X, Layers
} from 'lucide-react';
import api from '../../services/api';

const Jobs = () => {
  // State quản lý danh sách & phân trang
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // State bộ lọc
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  // State Modal Chi tiết
  const [selectedJob, setSelectedJob] = useState(null);

  // State Modal Từ chối
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectTargetId, setRejectTargetId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  // State Modal Xác nhận xóa
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);

  // State xử lý loading cho hành động button
  const [actionLoading, setActionLoading] = useState(false);
  const [notification, setNotification] = useState(null);

  // Hiển thị thông báo tạm thời
  const showToast = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  // Gọi API lấy danh sách việc làm
  const fetchJobs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page: page,
        size: 10,
      };
      if (keyword.trim()) params.keyword = keyword.trim();
      if (statusFilter !== 'ALL') params.status = statusFilter;

      const response = await api.get('/admin/jobs', { params });
      
      // Xử lý dữ liệu trả về theo chuẩn ApiResponse<Page<JobResponse>>
      const responseData = response.data?.data || response.data;
      if (responseData && responseData.content) {
        setJobs(responseData.content);
        setTotalPages(responseData.totalPages || 1);
        setTotalElements(responseData.totalElements || 0);
      } else if (Array.isArray(responseData)) {
        setJobs(responseData);
        setTotalPages(1);
        setTotalElements(responseData.length);
      } else {
        setJobs([]);
      }
    } catch (err) {
      console.error('Lỗi khi tải danh sách tin tuyển dụng:', err);
      setError('Không thể tải danh sách tin tuyển dụng. Vui lòng kiểm tra lại kết nối!');
    } finally {
      setLoading(false);
    }
  }, [page, keyword, statusFilter]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  // Tìm kiếm với debounce đơn giản
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(0);
    fetchJobs();
  };

  // 1. Phê duyệt tin tuyển dụng
  const handleApprove = async (jobId) => {
    setActionLoading(true);
    try {
      await api.patch(`/admin/jobs/${jobId}/approve`);
      showToast('Đã phê duyệt tin tuyển dụng thành công!');
      fetchJobs();
      if (selectedJob && selectedJob.id === jobId) {
        setSelectedJob(prev => ({ ...prev, status: 'PUBLISHED' }));
      }
    } catch (err) {
      console.error('Lỗi duyệt bài:', err);
      showToast(err.response?.data?.message || 'Có lỗi xảy ra khi phê duyệt tin tuyển dụng', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  // 2. Mở modal từ chối
  const openRejectModal = (jobId) => {
    setRejectTargetId(jobId);
    setRejectReason('');
    setRejectModalOpen(true);
  };

  // Xác nhận từ chối tin tuyển dụng
  const handleConfirmReject = async () => {
    if (!rejectTargetId) return;
    setActionLoading(true);
    try {
      await api.patch(`/admin/jobs/${rejectTargetId}/reject`, null, {
        params: { reason: rejectReason }
      });
      showToast('Đã từ chối tin tuyển dụng.');
      setRejectModalOpen(false);
      setRejectTargetId(null);
      fetchJobs();
      if (selectedJob && selectedJob.id === rejectTargetId) {
        setSelectedJob(prev => ({ ...prev, status: 'REJECTED' }));
      }
    } catch (err) {
      console.error('Lỗi từ chối bài:', err);
      showToast(err.response?.data?.message || 'Có lỗi xảy ra khi từ chối tin tuyển dụng', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  // 3. Mở modal xóa
  const openDeleteModal = (jobId) => {
    setDeleteTargetId(jobId);
    setDeleteModalOpen(true);
  };

  // Xác nhận xóa tin tuyển dụng
  const handleConfirmDelete = async () => {
    if (!deleteTargetId) return;
    setActionLoading(true);
    try {
      await api.delete(`/admin/jobs/${deleteTargetId}`);
      showToast('Đã xóa tin tuyển dụng thành công!');
      setDeleteModalOpen(false);
      if (selectedJob && selectedJob.id === deleteTargetId) {
        setSelectedJob(null);
      }
      setDeleteTargetId(null);
      fetchJobs();
    } catch (err) {
      console.error('Lỗi xóa tin tuyển dụng:', err);
      showToast(err.response?.data?.message || 'Có lỗi xảy ra khi xóa tin tuyển dụng', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  // Function render Status Badge
  const renderStatusBadge = (status) => {
    switch (status) {
      case 'PUBLISHED':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            <span className="w-1.5 h-1.5 mr-1.5 rounded-full bg-emerald-500"></span>
            Đã duyệt / Hiển thị
          </span>
        );
      case 'PENDING_APPROVAL':
      case 'PENDING':
      case 'DRAFT':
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
      case 'CLOSED':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
            <span className="w-1.5 h-1.5 mr-1.5 rounded-full bg-slate-400"></span>
            Đã đóng
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
            {status}
          </span>
        );
    }
  };

  // Format mức lương
  const formatSalary = (min, max) => {
    if (!min && !max) return 'Thỏa thuận';
    if (min && max) return `${(min / 1000000).toLocaleString()}tr - ${(max / 1000000).toLocaleString()}tr VNĐ`;
    if (min) return `Từ ${(min / 1000000).toLocaleString()}tr VNĐ`;
    return `Đến ${(max / 1000000).toLocaleString()}tr VNĐ`;
  };

  return (
    <div className="space-y-6 p-6">
      {/* Thông báo Toast */}
      {notification && (
        <div className={`fixed top-4 right-4 z-50 p-4 rounded-xl shadow-lg border text-sm font-medium transition-all transform duration-300 ${
          notification.type === 'error'
            ? 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950 dark:border-rose-800 dark:text-rose-200'
            : 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950 dark:border-emerald-800 dark:text-emerald-200'
        }`}>
          {notification.message}
        </div>
      )}

      {/* Header trang */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Briefcase className="w-7 h-7 text-emerald-600 dark:text-emerald-400" />
            Quản lý tin tuyển dụng
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Duyệt, từ chối và quản lý tất cả bài đăng tuyển dụng trên hệ thống (Tổng: {totalElements} tin)
          </p>
        </div>
        <button
          onClick={fetchJobs}
          disabled={loading}
          className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors shadow-sm disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin text-emerald-600' : ''}`} />
          Làm mới
        </button>
      </div>

      {/* Thanh Tìm kiếm và Bộ lọc */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4 md:space-y-0 md:flex md:items-center md:justify-between md:gap-4">
        <form onSubmit={handleSearchSubmit} className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm theo tiêu đề, tên công ty hoặc kỹ năng..."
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
            { id: 'PENDING_APPROVAL', label: 'Chờ duyệt' },
            { id: 'PUBLISHED', label: 'Đã xuất bản' },
            { id: 'REJECTED', label: 'Từ chối' },
            { id: 'CLOSED', label: 'Đã đóng' },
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

      {/* Bảng danh sách tin tuyển dụng */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <RefreshCw className="w-8 h-8 text-emerald-600 animate-spin mx-auto mb-3" />
            <p className="text-sm text-slate-500 dark:text-slate-400">Đang tải dữ liệu tin tuyển dụng...</p>
          </div>
        ) : error ? (
          <div className="p-12 text-center">
            <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
            <p className="text-sm text-rose-600 font-medium mb-3">{error}</p>
            <button
              onClick={fetchJobs}
              className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 transition-colors"
            >
              Thử lại
            </button>
          </div>
        ) : jobs.length === 0 ? (
          <div className="p-12 text-center">
            <Briefcase className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">Không tìm thấy tin tuyển dụng nào</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc trạng thái.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  <th className="py-4 px-6">Tin tuyển dụng</th>
                  <th className="py-4 px-6">Doanh nghiệp</th>
                  <th className="py-4 px-6">Mức lương & Địa điểm</th>
                  <th className="py-4 px-6">Trạng thái</th>
                  <th className="py-4 px-6 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                    {/* Vị trí công việc */}
                    <td className="py-4 px-6">
                      <div className="font-semibold text-slate-900 dark:text-white hover:text-emerald-600 transition-colors cursor-pointer" onClick={() => setSelectedJob(job)}>
                        {job.title}
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {job.level && <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded font-medium">{job.level}</span>}
                        {job.category && <span className="text-slate-400">• {job.category}</span>}
                        {job.jobType && <span className="text-slate-400">• {job.jobType}</span>}
                      </div>
                    </td>

                    {/* Công ty */}
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-2.5">
                        {job.company?.logoUrl ? (
                          <img src={job.company.logoUrl} alt={job.company.name} className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-700" />
                        ) : (
                          <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                            <Building2 className="w-4 h-4" />
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-slate-900 dark:text-slate-200 line-clamp-1">{job.company?.name || 'Chưa cập nhật'}</p>
                          <p className="text-xs text-slate-400">{job.company?.address || 'N/A'}</p>
                        </div>
                      </div>
                    </td>

                    {/* Lương & Địa điểm */}
                    <td className="py-4 px-6 whitespace-nowrap">
                      <div className="font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <DollarSign className="w-3.5 h-3.5" />
                        {formatSalary(job.minSalary, job.maxSalary)}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {job.location || 'Toàn quốc'}
                      </div>
                    </td>

                    {/* Trạng thái */}
                    <td className="py-4 px-6 whitespace-nowrap">
                      {renderStatusBadge(job.status)}
                    </td>

                    {/* Nút hành động */}
                    <td className="py-4 px-6 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Xem chi tiết - Luôn giữ nguyên để xem thông tin bài đăng */}
                        <button
                          onClick={() => setSelectedJob(job)}
                          title="Xem chi tiết"
                          className="p-2 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {/* Duyệt tin - Tự động ẩn sau khi đã Duyệt hoặc đã Từ chối */}
                        {job.status !== 'PUBLISHED' && job.status !== 'REJECTED' && (
                          <button
                            onClick={() => handleApprove(job.id)}
                            disabled={actionLoading}
                            title="Phê duyệt tin này"
                            className="p-2 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-colors disabled:opacity-50"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>
                        )}

                        {/* Từ chối tin - Tự động ẩn sau khi đã Duyệt hoặc đã Từ chối */}
                        {job.status !== 'PUBLISHED' && job.status !== 'REJECTED' && (
                          <button
                            onClick={() => openRejectModal(job.id)}
                            disabled={actionLoading}
                            title="Từ chối bài đăng"
                            className="p-2 rounded-lg text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/50 transition-colors disabled:opacity-50"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        )}

                        {/* Xóa tin - Luôn hiển thị */}
                        <button
                          onClick={() => openDeleteModal(job.id)}
                          disabled={actionLoading}
                          title="Xóa vĩnh viễn"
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

        {/* Thanh phân trang */}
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

      {/* Modal Xem chi tiết Tin tuyển dụng */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden my-8">
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between">
              <div>
                <span className="mb-2 block">{renderStatusBadge(selectedJob.status)}</span>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">{selectedJob.title}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{selectedJob.company?.name}</p>
              </div>
              <button
                onClick={() => setSelectedJob(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto text-sm">
              {/* Thông tin vắn tắt */}
              <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-800">
                <div>
                  <span className="text-xs text-slate-400 block">Mức lương</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">{formatSalary(selectedJob.minSalary, selectedJob.maxSalary)}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-400 block">Địa điểm</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">{selectedJob.location || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-400 block">Hình thức & Cấp bậc</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">{selectedJob.jobType} • {selectedJob.level || 'Chưa rõ'}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-400 block">Hạn nộp</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">{selectedJob.deadline || 'Không giới hạn'}</span>
                </div>
              </div>

              {/* Mô tả công việc */}
              <div>
                <h4 className="font-bold text-slate-900 dark:text-white mb-2">Mô tả công việc:</h4>
                <div className="whitespace-pre-line text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/30 p-4 rounded-xl">
                  {selectedJob.description || 'Chưa có thông tin mô tả.'}
                </div>
              </div>

              {/* Yêu cầu công việc */}
              {selectedJob.requirements && (
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white mb-2">Yêu cầu ứng viên:</h4>
                  <div className="whitespace-pre-line text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/30 p-4 rounded-xl">
                    {selectedJob.requirements}
                  </div>
                </div>
              )}

              {/* Quyền lợi */}
              {selectedJob.benefits && (
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white mb-2">Quyền lợi:</h4>
                  <div className="whitespace-pre-line text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/30 p-4 rounded-xl">
                    {selectedJob.benefits}
                  </div>
                </div>
              )}

              {/* Kỹ năng yêu cầu */}
              {selectedJob.skills && selectedJob.skills.size > 0 && (
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white mb-2">Kỹ năng chuyên môn:</h4>
                  <div className="flex flex-wrap gap-2">
                    {Array.from(selectedJob.skills).map((skill) => (
                      <span key={skill.id || skill.name} className="px-3 py-1 text-xs font-medium bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 rounded-lg border border-emerald-200 dark:border-emerald-800">
                        {skill.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3 bg-slate-50/50 dark:bg-slate-800/50">
              <button
                onClick={() => setSelectedJob(null)}
                className="px-4 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100"
              >
                Đóng
              </button>
              {selectedJob.status !== 'PUBLISHED' && (
                <button
                  onClick={() => handleApprove(selectedJob.id)}
                  disabled={actionLoading}
                  className="px-4 py-2 text-xs font-medium rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm"
                >
                  Duyệt đăng tin này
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
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Từ chối tin tuyển dụng</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Nhập lý do từ chối để thông báo cho Nhà tuyển dụng chỉnh sửa lại nội dung.
            </p>
            <textarea
              rows={4}
              placeholder="VD: Vi phạm quy định tiêu chuẩn an toàn, nội dung chứa từ khóa không phù hợp..."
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
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">Xác nhận xóa tin tuyển dụng?</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
              Hành động này sẽ xóa hoàn toàn bài đăng cùng tất cả ứng tuyển liên quan khỏi cơ sở dữ liệu và không thể hoàn tác.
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

export default Jobs;