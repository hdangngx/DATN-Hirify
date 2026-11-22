import DashboardDialog from '../../components/DashboardDialog'
import DeleteDialog from './DeleteDialog'
import React, { useState, useEffect, useCallback } from 'react';
import {
  Search, CheckCircle, XCircle, Trash2, Eye,
  AlertCircle, RefreshCw, X
} from 'lucide-react';
import api from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import PageHeader from '../../components/PageHeader';
import Pagination from '../../components/Pagination';

export default function AdminJobs() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('PENDING_APPROVAL');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  const [deleteTarget, setDeleteTarget] = useState(null);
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
      const data = response.data?.data?.content
        ? response.data.data
        : response.data?.data?.data || response.data?.data || response.data;

      if (data && data.content) {
        setJobs(data.content);
        const total = Number(data.totalElements ?? data.page?.totalElements ?? data.content.length);
        setTotalPages(Number(data.totalPages ?? data.page?.totalPages ?? (total > 0 ? Math.ceil(total / 10) : 0)));
        setTotalElements(total);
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
    setDeleteTarget(null);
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
    <div className="admin-page workspace-page">
      {toast && (
        <div className="admin-feedback admin-toast" role={toast.type === 'error' ? 'alert' : 'status'}>
          {toast.message}
        </div>
      )}

      <PageHeader
        eyebrow="Quản trị hệ thống"
        title="Kiểm duyệt tin tuyển dụng"
        description="Xem cảnh báo an toàn nội dung, phê duyệt hoặc từ chối bài đăng của doanh nghiệp."
      />

      {/* Bộ lọc và Tìm kiếm */}
      <div className="card admin-filterbar">
          <label className="admin-search">
            <span className="admin-field-label">Tìm tin tuyển dụng</span>
            <span className="relative block">
              <Search size={16} className="admin-search-icon" aria-hidden="true" />
              <input className="input" placeholder="Tiêu đề hoặc công ty" value={keyword}
                onChange={(e) => setKeyword(e.target.value)} />
            </span>
          </label>

        <div className="admin-filters" role="group" aria-label="Trạng thái">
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
              className="admin-filter"
              aria-pressed={statusFilter === tab.id}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bảng Tin tuyển dụng */}
      <div className="card admin-table-frame overflow-hidden">
        {loading ? (
          <div className="admin-state" role="status">
            <RefreshCw className="w-5 h-5 text-jade-700 animate-spin mx-auto mb-3" />
            <p className="text-sm font-medium">Đang tải danh sách bài đăng...</p>
          </div>
        ) : error ? (
          <div className="admin-state" role="alert">{error}</div>
        ) : jobs.length === 0 ? (
          <div className="admin-state">Không có tin tuyển dụng nào theo bộ lọc này.</div>
        ) : (
          <>
            <p className="admin-table-hint">Cuộn ngang để xem thêm cột và thao tác.</p>
            <div className="dashboard-scroll" tabIndex={0} role="region" aria-label="Danh sách tin tuyển dụng">
              <table role="table" className="admin-table w-full min-w-[740px] text-left">
                <thead role="rowgroup" className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
                  <tr role="row">
                    <th role="columnheader" scope="col" className="py-4 px-6">Tin tuyển dụng</th>
                    <th role="columnheader" scope="col" className="py-4 px-6">Công ty</th>
                    <th role="columnheader" scope="col" className="py-4 px-6">Mức lương & Nơi làm</th>
                    <th role="columnheader" scope="col" className="py-4 px-6">Sàng lọc AI</th>
                    <th role="columnheader" scope="col" className="py-4 px-6">Trạng thái</th>
                    <th role="columnheader" scope="col" className="py-4 px-6 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody role="rowgroup" className="divide-y divide-slate-200">
                  {jobs.map((j) => (
                    <tr role="row" key={j.id} className="hover:bg-slate-50/80 transition-colors">
                      <th role="rowheader" scope="row" data-primary className="py-4 px-6">
                        <div className="font-semibold text-slate-900">{j.title}</div>
                        <div className="text-xs text-slate-400 mt-0.5">{j.category || 'Khác'}{j.jobType && ` · ${j.jobType}`}</div>
                      </th>
                      <td role="cell" className="py-4 px-6 font-medium text-slate-700">
                        <span className="admin-cell-label" aria-hidden="true">Công ty</span>
                        <div>{j.company?.name || 'Doanh nghiệp'}</div>
                      </td>
                      <td role="cell" className="py-4 px-6">
                        <span className="admin-cell-label" aria-hidden="true">Lương và địa điểm</span>
                        <div><div className="font-medium text-emerald-700">{formatSalary(j.minSalary, j.maxSalary)}</div>
                        <div className="text-xs text-slate-400">{j.location}</div></div>
                      </td>
                      <td role="cell" className="py-4 px-6">
                        <span className="admin-cell-label" aria-hidden="true">Sàng lọc AI</span>
                        <div>{j.riskLevel === 'MALICIOUS' ? (
                          <StatusBadge tone="danger" label="Độc hại" />
                        ) : j.riskLevel === 'SUSPICIOUS' ? (
                          <StatusBadge tone="warning" label={`Nghi vấn (${j.trustScore}%)`} />
                        ) : (
                          <StatusBadge tone="positive" label={`An toàn (${j.trustScore || 100}%)`} />
                        )}</div>
                      </td>
                      <td role="cell" className="py-4 px-6">
                        <span className="admin-cell-label" aria-hidden="true">Trạng thái</span>
                        <div><StatusBadge status={j.status} /></div>
                      </td>
                      <td role="cell" className="py-4 px-6 text-right whitespace-nowrap">
                        <span className="admin-cell-label" aria-hidden="true">Thao tác</span>
                        <div><div className="admin-row-actions flex items-center justify-end gap-1">
                          <button
                            onClick={() => setSelectedJob(j)}
                            title="Xem chi tiết"
                            aria-label="Xem chi tiết"
                            className="admin-icon-action"
                          >
                            <Eye size={16} />
                            <span className="admin-action-label" aria-hidden="true">Chi tiết</span>
                          </button>
                          {j.status !== 'PUBLISHED' && (
                            <button
                              onClick={() => handleApprove(j.id)}
                              disabled={actionLoading}
                              title="Phê duyệt bài đăng"
                              aria-label="Phê duyệt bài đăng"
                              className="admin-icon-action" data-action="approve"
                            >
                              <CheckCircle size={16} />
                              <span className="admin-action-label" aria-hidden="true">Phê duyệt</span>
                            </button>
                          )}
                          {j.status !== 'REJECTED' && (
                            <button
                              onClick={() => openRejectModal(j.id)}
                              disabled={actionLoading}
                              title="Từ chối duyệt"
                              aria-label="Từ chối duyệt"
                              className="admin-icon-action" data-action="reject"
                            >
                              <XCircle size={16} />
                              <span className="admin-action-label" aria-hidden="true">Từ chối</span>
                            </button>
                          )}
                          <button
                            onClick={() => setDeleteTarget(j)}
                            disabled={actionLoading}
                            title="Xóa tin đăng"
                            aria-label="Xóa tin đăng"
                            className="admin-icon-action" data-action="delete"
                          >
                            <Trash2 size={16} />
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

      {deleteTarget && (
        <DeleteDialog title="Xóa tin tuyển dụng" onClose={() => setDeleteTarget(null)}
          onConfirm={() => handleDelete(deleteTarget.id)}>
          Tin “{deleteTarget.title}” sẽ bị xóa vĩnh viễn.
        </DeleteDialog>
      )}

      {/* Modal Xem chi tiết tin */}
      {selectedJob && (
        <DashboardDialog labelledBy="admin-job-title" onClose={() => setSelectedJob(null)}>
          <div className="w-2xl max-w-full p-4 sm:p-6 space-y-4">
            <div className="flex justify-between items-start border-b pb-3">
              <div>
                <h3 id="admin-job-title" className="text-xl font-bold text-slate-900">{selectedJob.title}</h3>
                <p className="text-xs text-slate-500 mt-1">{selectedJob.company?.name} • {selectedJob.location}</p>
              </div>
              <button type="button" aria-label="Đóng" onClick={() => setSelectedJob(null)} className="admin-icon-action">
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

            <div className="flex flex-wrap justify-end gap-3 pt-3 border-t">
              <button onClick={() => setSelectedJob(null)} className="btn-secondary">
                Đóng
              </button>
              {selectedJob.status !== 'PUBLISHED' && (
                <button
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

      {/* Modal Từ chối */}
      {rejectModalOpen && (
        <DashboardDialog labelledBy="admin-job-reject-title" onClose={() => setRejectModalOpen(false)}>
          <div className="w-md max-w-full p-4 sm:p-6 space-y-4">
            <h3 id="admin-job-reject-title" className="text-lg font-bold text-slate-900">Từ chối bài đăng tuyển dụng</h3>
            <label className="admin-field-label block" htmlFor="admin-reject-reason">Lý do từ chối</label>
            <textarea
              rows={4}
              placeholder="Nhập lý do từ chối (VD: Nội dung vi phạm chính sách, sai lệch thông tin...)"
              id="admin-reject-reason"
              data-initial-focus
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="input resize-y"
            />
            <div className="flex flex-wrap justify-end gap-3">
              <button onClick={() => setRejectModalOpen(false)} className="btn-secondary">
                Hủy bỏ
              </button>
              <button onClick={handleConfirmReject} disabled={actionLoading} className="btn-primary">
                Xác nhận từ chối
              </button>
            </div>
          </div>
        </DashboardDialog>
      )}
    </div>
  );
}
