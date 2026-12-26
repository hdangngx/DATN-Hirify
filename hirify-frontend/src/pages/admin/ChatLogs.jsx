import {
  Bot,
  Calendar,
  Clock,
  Eye,
  MessageSquare,
  RefreshCw,
  Search,
  User,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import AIMarkdown from '../../components/AIMarkdown'
import DashboardDialog from '../../components/DashboardDialog'
import EmptyState from '../../components/EmptyState'
import PageHeader from '../../components/PageHeader'
import Pagination from '../../components/Pagination'
import StatusBadge from '../../components/StatusBadge'
import adminApi from '../../services/adminApi'
import { roleLabel } from '../../utils/status'
import './admin-pages.css'

export default function AdminChatLogs() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [keyword, setKeyword] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [page, setPage] = useState(0)
  const [pageSize] = useState(10)
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)

  const [selectedSession, setSelectedSession] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const fetchChatLogs = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await adminApi.getChatLogs({
        keyword: keyword.trim(),
        page,
        size: pageSize,
      })

      if (response.data && response.data.success) {
        const pageData = response.data.data?.content
          ? response.data.data
          : response.data.data?.data || response.data.data || {}
        const total = Number(
          pageData.totalElements ?? pageData.page?.totalElements ?? pageData.content?.length ?? 0
        )
        setLogs(pageData.content || [])
        setTotalPages(
          Number(
            pageData.totalPages ??
              pageData.page?.totalPages ??
              (total > 0 ? Math.ceil(total / pageSize) : 0)
          )
        )
        setTotalElements(total)
      } else {
        setError(response.data?.message || 'Không thể tải nhật ký trò chuyện.')
      }
    } catch (err) {
      console.error('Lỗi khi gọi API chat-logs:', err)
      setError(
        err.response?.data?.message || 'Đã xảy ra lỗi kết nối máy chủ. Vui lòng thử lại sau.'
      )
    } finally {
      setLoading(false)
    }
  }, [keyword, page, pageSize])

  useEffect(() => {
    fetchChatLogs()
  }, [fetchChatLogs])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    setKeyword(searchInput)
    setPage(0)
  }

  const handleResetSearch = () => {
    setSearchInput('')
    setKeyword('')
    setPage(0)
  }

  const handleOpenDetail = (session) => {
    setSelectedSession(session)
    setIsModalOpen(true)
  }

  const handleCloseDetail = () => {
    setSelectedSession(null)
    setIsModalOpen(false)
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A'
    try {
      const date = new Date(dateString)
      return new Intl.DateTimeFormat('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(date)
    } catch {
      return dateString
    }
  }

  return (
    <div className="admin-page admin-workspace workspace-page">
      <PageHeader
        eyebrow="Giám sát trợ lý AI"
        title="Nhật ký trợ lý AI"
        description={`Tra cứu các phiên hội thoại giữa người dùng và trợ lý Hirify · ${totalElements.toLocaleString('vi-VN')} phiên`}
        action={
          <button
            type="button"
            onClick={fetchChatLogs}
            disabled={loading}
            className="btn-secondary"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
            Làm mới
          </button>
        }
      />

      <form
        onSubmit={handleSearchSubmit}
        role="search"
        className="admin-ui-toolbar admin-ui-enter admin-ui-enter-1"
      >
        <div className="admin-ui-search-box">
          <label className="sr-only" htmlFor="chat-log-search">
            Tìm phiên trò chuyện
          </label>
          <Search size={15} className="admin-ui-search-icon" aria-hidden="true" />
          <input
            id="chat-log-search"
            type="search"
            className="input admin-ui-search-input"
            placeholder="Tiêu đề phiên, tên hoặc email người dùng..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          {searchInput && (
            <button
              type="button"
              onClick={handleResetSearch}
              aria-label="Xóa từ khóa"
              className="admin-ui-search-clear"
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </div>
        <button type="submit" className="btn-primary">
          Tìm kiếm
        </button>
      </form>

      {error && (
        <div className="admin-feedback" role="alert">
          <span>{error}</span>
        </div>
      )}

      <div className="admin-ui-panel admin-table-frame admin-ui-enter admin-ui-enter-2">
        {loading ? (
          <div className="space-y-3 p-5" role="status">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="admin-ui-skel h-12 w-full" />
            ))}
          </div>
        ) : logs.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="Chưa có nhật ký trò chuyện nào"
              description={
                keyword
                  ? 'Không tìm thấy phiên hội thoại khớp với từ khóa của bạn.'
                  : 'Chưa có phiên hội thoại AI nào được lưu trữ.'
              }
            />
          </div>
        ) : (
          <>
            <p className="admin-table-hint">Cuộn ngang để xem thêm cột và thao tác.</p>
            <div className="dashboard-scroll" tabIndex={0} role="region" aria-label="Lịch sử trò chuyện">
              <table role="table" className="admin-table w-full min-w-[680px] text-left">
                <thead role="rowgroup">
                  <tr role="row">
                    <th role="columnheader" scope="col">ID</th>
                    <th role="columnheader" scope="col">Người dùng</th>
                    <th role="columnheader" scope="col">Vai trò</th>
                    <th role="columnheader" scope="col">Tiêu đề phiên</th>
                    <th role="columnheader" scope="col" className="text-center">Tin nhắn</th>
                    <th role="columnheader" scope="col">Cập nhật</th>
                    <th role="columnheader" scope="col" className="text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  {logs.map((item) => {
                    const msgCount = Array.isArray(item.messages) ? item.messages.length : 0
                    return (
                      <tr role="row" key={item.id}>
                        <td role="cell" className="font-mono text-xs text-muted">
                          <span className="admin-cell-label" aria-hidden="true">ID</span>
                          <div>#{item.id}</div>
                        </td>
                        <td role="cell">
                          <span className="admin-cell-label" aria-hidden="true">Người dùng</span>
                          <div>
                            <div className="flex items-center gap-3">
                              <div
                                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#e4ede0] text-xs font-bold text-[#2f5235]"
                                aria-hidden="true"
                              >
                                {item.userFullName
                                  ? item.userFullName.charAt(0).toUpperCase()
                                  : 'U'}
                              </div>
                              <div className="min-w-0">
                                <div className="font-semibold text-ink">
                                  {item.userFullName || 'Không xác định'}
                                </div>
                                <div className="text-xs text-muted">
                                  {item.userEmail || 'N/A'}
                                </div>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td role="cell">
                          <span className="admin-cell-label" aria-hidden="true">Vai trò</span>
                          <div>
                            <StatusBadge label={roleLabel(item.userRole || 'ROLE_CANDIDATE')} />
                          </div>
                        </td>
                        <th role="rowheader" scope="row" data-primary className="max-w-xs font-semibold">
                          {item.title || 'Phiên trò chuyện mới'}
                        </th>
                        <td role="cell" className="text-center">
                          <span className="admin-cell-label" aria-hidden="true">Tin nhắn</span>
                          <div>
                            <span className="inline-flex items-center rounded-full border border-[#dce4d8] bg-[#f6f8f4] px-2.5 py-0.5 text-xs font-semibold text-ink tabular-nums">
                              {msgCount} tin
                            </span>
                          </div>
                        </td>
                        <td role="cell" className="text-xs text-muted whitespace-nowrap">
                          <span className="admin-cell-label" aria-hidden="true">Cập nhật</span>
                          <div>
                            <span className="inline-flex items-center gap-1.5">
                              <Clock size={13} aria-hidden="true" />
                              {formatDate(item.updatedAt || item.createdAt)}
                            </span>
                          </div>
                        </td>
                        <td role="cell" className="text-right whitespace-nowrap">
                          <span className="admin-cell-label" aria-hidden="true">Thao tác</span>
                          <div>
                            <button
                              type="button"
                              onClick={() => handleOpenDetail(item)}
                              className="btn-secondary whitespace-nowrap"
                            >
                              <Eye size={14} aria-hidden="true" />
                              Xem phiên
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        <Pagination
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          pageSize={pageSize}
          onPageChange={setPage}
        />
      </div>

      {/* Transcript Audit Modal */}
      {isModalOpen && selectedSession && (
        <DashboardDialog labelledBy="admin-chat-title" onClose={handleCloseDetail}>
          <div className="flex max-h-[85dvh] w-3xl max-w-full flex-col overflow-hidden">
            <div className="flex items-center justify-between gap-4 border-b border-[#e5ebe1] bg-[#fafaf6] p-5">
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#18251d] text-[#9de0aa]"
                  aria-hidden="true"
                >
                  <MessageSquare size={18} />
                </div>
                <div className="min-w-0">
                  <h3 id="admin-chat-title" className="truncate text-base font-bold text-ink">
                    {selectedSession.title || 'Chi tiết phiên hội thoại'}
                  </h3>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                    <span className="inline-flex items-center gap-1">
                      <User size={13} aria-hidden="true" />
                      {selectedSession.userFullName} ({selectedSession.userEmail})
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar size={13} aria-hidden="true" />
                      {formatDate(selectedSession.createdAt)}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseDetail}
                className="admin-icon-action"
                aria-label="Đóng"
              >
                <X size={19} aria-hidden="true" />
              </button>
            </div>

            <div className="admin-ui-audit-stream thin-scrollbar">
              {!selectedSession.messages || selectedSession.messages.length === 0 ? (
                <div className="p-8 text-center text-sm text-muted">
                  Phiên hội thoại này không có nội dung tin nhắn.
                </div>
              ) : (
                selectedSession.messages.map((msg, index) => {
                  const isUser = msg.sender === 'USER'
                  return (
                    <div
                      key={index}
                      className={`admin-ui-audit-msg ${isUser ? 'is-user' : ''}`}
                    >
                      <div
                        className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-xs font-bold ${
                          isUser
                            ? 'bg-[#e4ede0] text-[#2f5235]'
                            : 'bg-[#18251d] text-[#9de0aa]'
                        }`}
                        aria-hidden="true"
                      >
                        {isUser ? <User size={15} /> : <Bot size={15} />}
                      </div>
                      <div className={`admin-ui-audit-bubble ${isUser ? 'is-user' : 'is-ai'}`}>
                        <div className="mb-1 text-[11px] font-semibold opacity-75">
                          {isUser
                            ? selectedSession.userFullName || 'Người dùng'
                            : 'Trợ lý Hirify AI'}
                        </div>
                        {isUser ? msg.content : <AIMarkdown content={msg.content} />}
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            <div className="flex justify-end border-t border-[#e5ebe1] bg-[#fafaf6] p-4">
              <button type="button" onClick={handleCloseDetail} className="btn-secondary">
                Đóng
              </button>
            </div>
          </div>
        </DashboardDialog>
      )}
    </div>
  )
}
