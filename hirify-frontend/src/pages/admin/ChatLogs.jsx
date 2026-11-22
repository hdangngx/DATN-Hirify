import DashboardDialog from '../../components/DashboardDialog'
import React, { useState, useEffect, useCallback } from 'react';
import {
  MessageSquare,
  Search,
  Eye,
  User,
  Clock,
  Bot,
  X,
  RefreshCw,
  Calendar
} from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import StatusBadge from '../../components/StatusBadge';
import { roleLabel } from '../../utils/status';
import api from '../../services/api';
import AIMarkdown from '../../components/AIMarkdown';
import Pagination from '../../components/Pagination';

export default function AdminChatLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // States hỗ trợ tìm kiếm & phân trang
  const [keyword, setKeyword] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  // State xem chi tiết phiên hội thoại (Modal)
  const [selectedSession, setSelectedSession] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Gọi API lấy danh sách nhật ký chat từ Backend
  const fetchChatLogs = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get('/admin/chat-logs', {
        params: {
          keyword: keyword.trim(),
          page: page,
          size: pageSize,
        },
      });

      if (response.data && response.data.success) {
        const pageData = response.data.data?.content
          ? response.data.data
          : response.data.data?.data || response.data.data || {};
        const total = Number(pageData.totalElements ?? pageData.page?.totalElements ?? pageData.content?.length ?? 0);
        setLogs(pageData.content || []);
        setTotalPages(Number(pageData.totalPages ?? pageData.page?.totalPages ?? (total > 0 ? Math.ceil(total / pageSize) : 0)));
        setTotalElements(total);
      } else {
        setError(response.data?.message || 'Không thể tải nhật ký trò chuyện.');
      }
    } catch (err) {
      console.error('Lỗi khi gọi API chat-logs:', err);
      setError(
        err.response?.data?.message ||
        'Đã xảy ra lỗi kết nối máy chủ. Vui lòng thử lại sau.'
      );
    } finally {
      setLoading(false);
    }
  }, [keyword, page, pageSize]);

  useEffect(() => {
    fetchChatLogs();
  }, [fetchChatLogs]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setKeyword(searchInput);
    setPage(0);
  };

  const handleResetSearch = () => {
    setSearchInput('');
    setKeyword('');
    setPage(0);
  };

  const handleOpenDetail = (session) => {
    setSelectedSession(session);
    setIsModalOpen(true);
  };

  const handleCloseDetail = () => {
    setSelectedSession(null);
    setIsModalOpen(false);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      return new Intl.DateTimeFormat('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(date);
    } catch {
      return dateString;
    }
  };



  return (
    <div className="admin-page workspace-page">
      <PageHeader
        eyebrow="Quản trị hệ thống"
        title="Nhật ký trợ lý AI"
        description="Tra cứu các phiên trò chuyện giữa người dùng và trợ lý Hirify."
        action={<button type="button" onClick={fetchChatLogs} disabled={loading} className="btn-secondary">
          <RefreshCw size={16} aria-hidden="true" /> Làm mới
        </button>}
      />

      <form onSubmit={handleSearchSubmit} role="search" className="card admin-filterbar">
          <div className="admin-search">
            <label className="admin-field-label" htmlFor="chat-log-search">Tìm phiên trò chuyện</label>
            <span className="relative block">
              <Search size={16} className="admin-search-icon" aria-hidden="true" />
              <input id="chat-log-search" className="input" placeholder="Tiêu đề, tên hoặc email" value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)} />
              {searchInput && (
                <button type="button" onClick={handleResetSearch} aria-label="Xóa từ khóa" className="admin-icon-action admin-search-clear">
                  <X size={16} />
                </button>
              )}
            </span>
          </div>
        <button type="submit" className="btn-primary">Tìm kiếm</button>
      </form>

      {error && (
        <div className="admin-feedback" role="alert">
          <span>{error}</span>
        </div>
      )}

      {/* Bảng Nhật ký Chat */}
      <div className="card admin-table-frame overflow-hidden">
        {loading ? (
          <div className="admin-state" role="status">
            <RefreshCw className="w-5 h-5 text-jade-700 animate-spin mx-auto mb-3" />
            <p className="text-sm font-medium">Đang tải nhật ký trò chuyện...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="admin-state">
            <MessageSquare className="w-6 h-6 text-muted mx-auto" />
            <p className="text-base font-semibold text-gray-700 mt-2">Chưa có nhật ký trò chuyện nào</p>
            <p className="text-sm text-gray-500">
              {keyword ? 'Không tìm thấy kết quả khớp với từ khóa của bạn.' : 'Chưa có phiên hội thoại AI nào được lưu trữ.'}
            </p>
          </div>
        ) : (
          <>
            <p className="admin-table-hint">Cuộn ngang để xem thêm cột và thao tác.</p>
            <div className="dashboard-scroll" tabIndex={0} role="region" aria-label="Lịch sử trò chuyện">
              <table role="table" className="admin-table w-full min-w-[650px] text-left">
                <thead role="rowgroup">
                  <tr role="row" className="bg-gray-50/80 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    <th role="columnheader" scope="col" className="py-3.5 px-4 text-center w-16">ID</th>
                    <th role="columnheader" scope="col" className="py-3.5 px-4">Người dùng</th>
                    <th role="columnheader" scope="col" className="py-3.5 px-4">Vai trò</th>
                    <th role="columnheader" scope="col" className="py-3.5 px-4">Tiêu đề phiên hội thoại</th>
                    <th role="columnheader" scope="col" className="py-3.5 px-4 text-center">Số tin nhắn</th>
                    <th role="columnheader" scope="col" className="py-3.5 px-4">Cập nhật lần cuối</th>
                    <th role="columnheader" scope="col" className="py-3.5 px-4 text-center">Thao tác</th>
                  </tr>
                </thead>
                <tbody role="rowgroup" className="divide-y divide-gray-200 text-sm text-gray-700">
                  {logs.map((item) => {
                    const msgCount = Array.isArray(item.messages) ? item.messages.length : 0;
                    return (
                      <tr role="row" key={item.id} className="hover:bg-gray-50/80 transition-colors">
                        <td role="cell" className="py-3.5 px-4 text-center font-mono text-xs text-gray-500">
                          <span className="admin-cell-label" aria-hidden="true">ID</span>
                          <div>#{item.id}</div>
                        </td>
                        <td role="cell" className="py-3.5 px-4">
                          <span className="admin-cell-label" aria-hidden="true">Người dùng</span>
                          <div><div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-jade-100 text-jade-800 font-semibold flex items-center justify-center text-xs flex-shrink-0">
                              {item.userFullName ? item.userFullName.charAt(0).toUpperCase() : 'U'}
                            </div>
                            <div>
                              <div className="font-semibold text-gray-900">{item.userFullName || 'Không xác định'}</div>
                              <div className="text-xs text-gray-500">{item.userEmail || 'N/A'}</div>
                            </div>
                          </div></div>
                        </td>
                        <td role="cell" className="py-3.5 px-4">
                          <span className="admin-cell-label" aria-hidden="true">Vai trò</span>
                          <div><StatusBadge label={roleLabel(item.userRole || 'ROLE_CANDIDATE')} /></div>
                        </td>
                        <th role="rowheader" scope="row" data-primary className="py-3.5 px-4 font-medium text-gray-900 max-w-xs">
                          {item.title || 'Phiên trò chuyện mới'}
                        </th>
                        <td role="cell" className="py-3.5 px-4 text-center">
                          <span className="admin-cell-label" aria-hidden="true">Tin nhắn</span>
                          <div><span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">
                            {msgCount} tin nhắn
                          </span></div>
                        </td>
                        <td role="cell" className="py-3.5 px-4 text-xs text-gray-500">
                          <span className="admin-cell-label" aria-hidden="true">Cập nhật</span>
                          <div><div className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-gray-400" />
                            {formatDate(item.updatedAt || item.createdAt)}
                          </div></div>
                        </td>
                        <td role="cell" className="py-3.5 px-4 text-center">
                          <span className="admin-cell-label" aria-hidden="true">Thao tác</span>
                          <div><button
                            onClick={() => handleOpenDetail(item)}
                            className="btn-secondary whitespace-nowrap"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Xem chi tiết
                          </button></div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Thanh Phân trang */}
        <Pagination
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          pageSize={pageSize}
          onPageChange={setPage}
        />
      </div>

      {/* Modal Xem chi tiết phiên trò chuyện */}
      {isModalOpen && selectedSession && (
        <DashboardDialog labelledBy="admin-chat-title" onClose={() => handleCloseDetail()}>
          <div className="flex max-h-[85dvh] w-3xl max-w-full flex-col">
            {/* Modal Header */}
            <div className="p-5 border-b border-gray-200 flex items-center justify-between bg-gray-50/80">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-jade-100 text-jade-800 flex items-center justify-center font-bold">
                  <MessageSquare size={18} aria-hidden="true" />
                </div>
                <div>
                  <h3 id="admin-chat-title" className="font-bold text-gray-900 text-base line-clamp-1">
                    {selectedSession.title || 'Chi tiết phiên hội thoại'}
                  </h3>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                    <span className="flex items-center gap-1">
                      <User className="w-3.5 h-3.5" />
                      {selectedSession.userFullName} ({selectedSession.userEmail})
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatDate(selectedSession.createdAt)}
                    </span>
                  </div>
                </div>
              </div>
              <button
                onClick={handleCloseDetail}
                className="admin-icon-action"
               aria-label="Đóng">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body - Danh sách tin nhắn */}
            <div className="p-6 overflow-y-auto flex-1 space-y-4 bg-gray-50/50">
              {!selectedSession.messages || selectedSession.messages.length === 0 ? (
                <div className="p-8 text-center text-gray-500 text-sm">
                  Phiên hội thoại này không có nội dung tin nhắn.
                </div>
              ) : (
                selectedSession.messages.map((msg, index) => {
                  const isUser = msg.sender === 'USER';
                  return (
                    <div
                      key={index}
                      className={`flex gap-3 max-w-[85%] ${
                        isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold ${
                          isUser
                            ? 'bg-emerald-600 text-white'
                            : 'bg-jade-100 text-jade-800 border border-emerald-200'
                        }`}
                      >
                        {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                      </div>
                      <div
                        className={`p-4 rounded-2xl text-sm leading-relaxed shadow-xs ${
                          isUser
                            ? 'bg-emerald-600 text-white rounded-tr-none whitespace-pre-wrap'
                            : 'bg-white text-gray-800 border border-gray-200 rounded-tl-none'
                        }`}
                      >
                        <div className="text-[11px] font-semibold mb-1 opacity-75">
                          {isUser ? selectedSession.userFullName || 'Người dùng' : 'Trợ lý Hirify AI'}
                        </div>
                        {isUser ? (
                          msg.content
                        ) : (
                          <AIMarkdown content={msg.content} />
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-gray-200 bg-white flex justify-end">
              <button
                onClick={handleCloseDetail}
                className="btn-secondary"
              >
                Đóng
              </button>
            </div>
          </div>
        </DashboardDialog>
      )}
    </div>
  );
}
