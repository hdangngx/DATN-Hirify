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
  AlertCircle,
  Sparkles,
  Calendar
} from 'lucide-react';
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

  const renderRoleBadge = (role) => {
    const normalizedRole = role ? role.toUpperCase() : 'ROLE_CANDIDATE';
    if (normalizedRole.includes('RECRUITER')) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200">
          Nhà tuyển dụng
        </span>
      );
    }
    if (normalizedRole.includes('ADMIN')) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800 border border-purple-200">
          Quản trị viên
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 border border-emerald-200">
        Ứng viên
      </span>
    );
  };

  return (
    <div className="space-y-6 p-6 max-w-7xl mx-auto">
      {/* Header trang */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-emerald-100 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <MessageSquare className="w-7 h-7 text-emerald-600" />
            Nhật ký Trợ lý AI (Chat Logs)
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Quản lý và giám sát toàn bộ các phiên hội thoại giữa Người dùng và Trợ lý Hirify AI
          </p>
        </div>
        <button
          onClick={fetchChatLogs}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-xl font-medium text-sm transition-colors border border-emerald-200/60 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Làm mới
        </button>
      </div>

      {/* Thanh tìm kiếm */}
      <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Tìm kiếm theo tiêu đề phiên, tên hoặc email người dùng..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
            />
            {searchInput && (
              <button
                type="button"
                onClick={handleResetSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 bg-emerald-600 text-white rounded-xl font-medium text-sm hover:bg-emerald-700 transition-colors shadow-sm flex items-center justify-center gap-2"
          >
            <Search className="w-4 h-4" />
            Tìm kiếm
          </button>
        </form>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-sm flex items-center gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-500" />
          <span>{error}</span>
        </div>
      )}

      {/* Bảng Nhật ký Chat */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-gray-500 flex flex-col items-center justify-center gap-3">
            <RefreshCw className="w-8 h-8 text-emerald-600 animate-spin" />
            <p className="text-sm font-medium">Đang tải nhật ký trò chuyện...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center text-gray-500 flex flex-col items-center justify-center gap-2">
            <MessageSquare className="w-12 h-12 text-gray-300" />
            <p className="text-base font-semibold text-gray-700 mt-2">Chưa có nhật ký trò chuyện nào</p>
            <p className="text-sm text-gray-500">
              {keyword ? 'Không tìm thấy kết quả khớp với từ khóa của bạn.' : 'Chưa có phiên hội thoại AI nào được lưu trữ.'}
            </p>
          </div>
        ) : (
          <div className="dashboard-scroll" tabIndex={0} role="region" aria-label="Lịch sử trò chuyện">
            <table className="w-full min-w-[650px] text-left border-collapse">
              <thead>
                <tr className="bg-gray-50/80 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <th scope="col" className="py-3.5 px-4 text-center w-16">ID</th>
                  <th scope="col" className="py-3.5 px-4">Người dùng</th>
                  <th scope="col" className="py-3.5 px-4">Vai trò</th>
                  <th scope="col" className="py-3.5 px-4">Tiêu đề phiên hội thoại</th>
                  <th scope="col" className="py-3.5 px-4 text-center">Số tin nhắn</th>
                  <th scope="col" className="py-3.5 px-4">Cập nhật lần cuối</th>
                  <th scope="col" className="py-3.5 px-4 text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 text-sm text-gray-700">
                {logs.map((item) => {
                  const msgCount = Array.isArray(item.messages) ? item.messages.length : 0;
                  return (
                    <tr key={item.id} className="hover:bg-gray-50/80 transition-colors">
                      <td className="py-3.5 px-4 text-center font-mono text-xs text-gray-500">
                        #{item.id}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-700 font-semibold flex items-center justify-center text-xs flex-shrink-0">
                            {item.userFullName ? item.userFullName.charAt(0).toUpperCase() : 'U'}
                          </div>
                          <div>
                            <div className="font-semibold text-gray-900">{item.userFullName || 'Không xác định'}</div>
                            <div className="text-xs text-gray-500">{item.userEmail || 'N/A'}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        {renderRoleBadge(item.userRole)}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-gray-900 max-w-xs truncate">
                        {item.title || 'Phiên trò chuyện mới'}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">
                          {msgCount} tin nhắn
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-gray-500">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-gray-400" />
                          {formatDate(item.updatedAt || item.createdAt)}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <button
                          onClick={() => handleOpenDetail(item)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg font-medium text-xs transition-colors border border-emerald-200/60"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Xem chi tiết
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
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
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden border border-gray-200">
            {/* Modal Header */}
            <div className="p-5 border-b border-gray-200 flex items-center justify-between bg-gray-50/80">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                  <Sparkles className="w-5 h-5 text-emerald-600" />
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
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-200/60 rounded-xl transition-colors"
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
                            : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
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
                className="px-5 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium text-sm rounded-xl transition-colors"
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