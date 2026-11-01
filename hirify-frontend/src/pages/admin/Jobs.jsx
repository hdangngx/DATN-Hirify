import React, { useState, useEffect, useCallback } from 'react';
import {
  Briefcase, Search, CheckCircle, XCircle, Trash2, Eye,
  Building2, MapPin, DollarSign, AlertCircle, ShieldAlert,
  ShieldCheck, RefreshCw, ChevronLeft, ChevronRight, X
} from 'lucide-react';
import api from '../../services/api';
import PageHeader from '../../components/PageHeader';

export default function AdminJobs() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('PENDING_APPROVAL');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  const [selectedJob, setSelectedJob] = useState(null);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectTargetId, setRejectTargetId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page: page,
        size: 10,
        status: statusFilter,
      };
      if (keyword.trim()) params.keyword = keyword.trim();

      const response = await api.get('/admin/jobs', { params });
      const data = response.data?.data || response.data;

      if (data && data.content) {
        setJobs(data.content);
        setTotalPages(data.totalPages || 1);
        setTotalElements(data.totalElements || 0);
      } else if (Array.isArray(data)) {
        setJobs(data);
        setTotalPages(1);
        setTotalElements(data.length);
      } else {
        setJobs([]);
      }
    } catch (err) {
      console.error('Lỗi khi tải danh sách tin tuyển dụng:', err);
      setError('Không thể tải danh sách bài đăng tuyển dụng.');
    } finally {
      setLoading(false);
    }
  }, [page, keyword, statusFilter]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const handleApprove = async (jobId) => {
    setActionLoading(true);
    try {
      await api.patch(`/admin/jobs/${jobId}/approve`);
      showToast('Đã phê duyệt tin tuyển dụng thành công!');
      fetchJobs();
      if (selectedJob && selectedJob.id === jobId) {
        setSelectedJob((prev) => ({ ...prev, status: 'PUBLISHED' }));
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Không thể duyệt bài đăng', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const openRejectModal = (jobId) => {
    setRejectTargetId(jobId);
    setRejectReason('');
    setRejectModalOpen(true);
  };

  const handleConfirmReject = async () => {
    if (!rejectTargetId) return;
    setActionLoading(true);
    try {
      await api.patch(`/admin/jobs/${rejectTargetId}/reject`, null, {
        params: { reason: rejectReason },
      });
      showToast('Đã từ chối tin tuyển dụng!');
      setRejectModalOpen(false);
      setRejectTargetId(null);
      fetchJobs();
      if (selectedJob && selectedJob.id === rejectTargetId) {
        setSelectedJob((prev) => ({ ...prev, status: 'REJECTED' }));
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Không thể từ chối tin', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (jobId) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa vĩnh viễn tin đăng này không?')) return;
    setActionLoading(true);
    try {
      await api.delete(`/admin/jobs/${jobId}`);
      showToast('Đã xóa bài đăng thành công!');
      if (selectedJob && selectedJob.id === jobId) {
        setSelectedJob(null);
      }
      fetchJobs();
    } catch (err) {
      showToast(err.response?.data?.message || 'Không thể xóa bài đăng', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const formatSalary = (min, max) => {
    if (!min && !max) return 'Thỏa thuận';
    if (min && !max) return `Từ ${(min / 1000000).toFixed(0)} tr`;
    if (!min && max) return `Đến ${(max / 1000000).toFixed(0)} tr`;
    return `${(min / 1000000).toFixed(0)} - ${(max / 1000000).toFixed(0)} triệu VNĐ`;
  };

  return (
    <div className="space-y-6 p-6">
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 p-4 rounded-xl shadow-lg border text-sm font-medium ${
            toast.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {toast.message}
        </div>
      )}

      <PageHeader
        eyebrow="Quản trị hệ thống"
        title="Kiểm duyệt & Quản lý Tin tuyển dụng"
        description="Kiểm tra an toàn nội dung, AI Scam/Prompt Injection Scanner và phê duyệt bài đăng từ doanh nghiệp."
      />

      {/* Bộ lọc và Tìm kiếm */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-4 md:space-y-0 md:flex md:items-center md:justify-between md:gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm theo tiêu đề tin, công ty..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0">
          {[
            { id: 'PENDING_APPROVAL', label: 'Cần kiểm duyệt' },
            { id: 'PUBLISHED', label: 'Đang hiển thị' },
            { id: 'REJECTED_CLOSED', label: 'Từ chối / Đã đóng' },
            { id: 'ALL', label: 'Tất cả' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setStatusFilter(tab.id);
                setPage(0);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                statusFilter === tab.id
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bảng Tin tuyển dụng */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500">
            <RefreshCw className="w-8 h-8 text-emerald-600 animate-spin mx-auto mb-3" />
            <p className="text-sm font-medium">Đang tải danh sách bài đăng...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-rose-600">{error}</div>
        ) : jobs.length === 0 ? (
          <div className="p-12 text-center text-slate-400">Không có tin tuyển dụng nào theo bộ lọc này.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="py-4 px-6">Tin tuyển dụng</th>
                  <th className="py-4 px-6">Công ty</th>
                  <th className="py-4 px-6">Mức lương & Nơi làm</th>
                  <th className="py-4 px-6">AI Kiểm duyệt</th>
                  <th className="py-4 px-6">Trạng thái</th>
                  <th className="py-4 px-6 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {jobs.map((j) => (
                  <tr key={j.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-6">
                      <div className="font-semibold text-slate-900 line-clamp-1">{j.title}</div>
                      <div className="text-xs text-slate-400 mt-0.5">{j.category || 'Khác'} · {j.jobType}</div>
                    </td>
                    <td className="py-4 px-6 font-medium text-slate-700">
                      {j.company?.name || 'Doanh nghiệp'}
                    </td>
                    <td className="py-4 px-6">
                      <div className="font-medium text-emerald-700">{formatSalary(j.minSalary, j.maxSalary)}</div>
                      <div className="text-xs text-slate-400">{j.location}</div>
                    </td>
                    <td className="py-4 px-6">
                      {j.riskLevel === 'MALICIOUS' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-300">
                          <ShieldAlert size={12} /> Độc hại
                        </span>
                      ) : j.riskLevel === 'SUSPICIOUS' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300">
                          <AlertCircle size={12} /> Nghi vấn ({j.trustScore}%)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                          <ShieldCheck size={12} /> An toàn ({j.trustScore || 100}%)
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-6">
                      <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-100 text-slate-700">
                        {j.status}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setSelectedJob(j)}
                          title="Xem chi tiết"
                          className="p-2 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50"
                        >
                          <Eye size={16} />
                        </button>
                        {j.status !== 'PUBLISHED' && (
                          <button
                            onClick={() => handleApprove(j.id)}
                            disabled={actionLoading}
                            title="Phê duyệt bài đăng"
                            className="p-2 rounded-lg text-emerald-600 hover:bg-emerald-50"
                          >
                            <CheckCircle size={16} />
                          </button>
                        )}
                        {j.status !== 'REJECTED' && (
                          <button
                            onClick={() => openRejectModal(j.id)}
                            disabled={actionLoading}
                            title="Từ chối duyệt"
                            className="p-2 rounded-lg text-amber-600 hover:bg-amber-50"
                          >
                            <XCircle size={16} />
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(j.id)}
                          disabled={actionLoading}
                          title="Xóa tin đăng"
                          className="p-2 rounded-lg text-rose-500 hover:bg-rose-50"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-200 flex items-center justify-between bg-slate-50">
            <span className="text-xs text-slate-500">
              Trang <span className="font-semibold text-slate-900">{page + 1}</span> / {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0 || loading}
                className="p-2 rounded-lg border bg-white text-xs disabled:opacity-40"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1 || loading}
                className="p-2 rounded-lg border bg-white text-xs disabled:opacity-40"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal Xem chi tiết tin */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-2xl p-6 space-y-4 my-8">
            <div className="flex justify-between items-start border-b pb-3">
              <div>
                <h3 className="text-xl font-bold text-slate-900">{selectedJob.title}</h3>
                <p className="text-xs text-slate-500 mt-1">{selectedJob.company?.name} • {selectedJob.location}</p>
              </div>
              <button onClick={() => setSelectedJob(null)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>

            {selectedJob.aiWarning && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0" />
                <span><strong>Cảnh báo AI Scanner:</strong> {selectedJob.aiWarning}</span>
              </div>
            )}

            <div className="max-h-[60vh] overflow-y-auto space-y-4 text-sm text-slate-700">
              <div>
                <h4 className="font-semibold text-slate-900 mb-1">Mô tả công việc:</h4>
                <p className="whitespace-pre-line bg-slate-50 p-3 rounded-lg border text-xs">{selectedJob.description}</p>
              </div>
              {selectedJob.requirements && (
                <div>
                  <h4 className="font-semibold text-slate-900 mb-1">Yêu cầu ứng viên:</h4>
                  <p className="whitespace-pre-line bg-slate-50 p-3 rounded-lg border text-xs">{selectedJob.requirements}</p>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t">
              <button onClick={() => setSelectedJob(null)} className="btn-secondary py-2 px-4 text-xs">
                Đóng
              </button>
              {selectedJob.status !== 'PUBLISHED' && (
                <button
                  onClick={() => handleApprove(selectedJob.id)}
                  className="btn-primary py-2 px-4 text-xs"
                >
                  Phê duyệt bài đăng
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Từ chối */}
      {rejectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Từ chối bài đăng tuyển dụng</h3>
            <textarea
              rows={4}
              placeholder="Nhập lý do từ chối (VD: Nội dung vi phạm chính sách, sai lệch thông tin...)"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="w-full p-3 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            <div className="flex justify-end gap-3">
              <button onClick={() => setRejectModalOpen(false)} className="btn-secondary py-2 px-4 text-xs">
                Hủy bỏ
              </button>
              <button onClick={handleConfirmReject} className="btn-primary bg-amber-600 hover:bg-amber-700 py-2 px-4 text-xs">
                Xác nhận từ chối
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}