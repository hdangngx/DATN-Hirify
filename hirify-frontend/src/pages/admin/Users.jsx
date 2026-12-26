import { RefreshCw, Search, UserCheck, UserX, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import EmptyState from '../../components/EmptyState'
import PageHeader from '../../components/PageHeader'
import Pagination from '../../components/Pagination'
import StatusBadge from '../../components/StatusBadge'
import { useAuth } from '../../context/AuthContext'
import adminApi from '../../services/adminApi'
import { roleLabel } from '../../utils/status'
import { collectPages, paginate, readPage } from '../../utils/dataIntegrity'
import './admin-pages.css'

export default function AdminUsers() {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [togglingId, setTogglingId] = useState(null)
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)
  const [keyword, setKeyword] = useState('')
  const [roleFilter, setRoleFilter] = useState('ALL')
  const pageSize = 10
  const [message, setMessage] = useState({ type: '', text: '' })

  const hasUserFilters = Boolean(keyword.trim() || roleFilter !== 'ALL')

  useEffect(() => {
    fetchUsers()
  }, [page, hasUserFilters, keyword, roleFilter])

  async function fetchUsers() {
    try {
      setLoading(true)
      const unwrapUsers = (data) =>
        data?.content ? data : data?.data?.data || data?.data || data

      if (hasUserFilters) {
        const allUsers = await collectPages(
          async (p, s) => unwrapUsers(await adminApi.getUsers({ page: p, size: s })),
          { pageSize: 100 }
        )
        const q = keyword.trim().toLowerCase()
        const filtered = allUsers.filter((u) => {
          const matchesRole = roleFilter === 'ALL' || u.role === roleFilter
          const matchesQuery =
            !q ||
            (u.fullName || '').toLowerCase().includes(q) ||
            (u.email || '').toLowerCase().includes(q)
          return matchesRole && matchesQuery
        })
        const paged = paginate(filtered, page, pageSize)
        setUsers(paged.content)
        setTotalPages(paged.totalPages)
        setTotalElements(paged.totalElements)
        if (paged.page !== page) setPage(paged.page)
      } else {
        const data = await adminApi.getUsers({ page, size: pageSize })
        const parsed = readPage(unwrapUsers(data))
        setUsers(parsed.content)
        setTotalPages(parsed.totalPages)
        setTotalElements(parsed.totalElements)
        if (parsed.totalPages > 0 && page >= parsed.totalPages) {
          setPage(parsed.totalPages - 1)
        }
      }
    } catch (err) {
      setMessage({
        type: 'error',
        text: err?.response?.data?.message || 'Không thể lấy danh sách người dùng từ Server.',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleToggleStatus = async (userId) => {
    try {
      setTogglingId(userId)
      setMessage({ type: '', text: '' })
      await adminApi.toggleUserStatus(userId)
      setMessage({ type: 'success', text: 'Thao tác thay đổi trạng thái tài khoản thành công.' })
      fetchUsers()
    } catch (err) {
      setMessage({
        type: 'error',
        text: err?.response?.data?.message || 'Không thể thay đổi trạng thái tài khoản.',
      })
    } finally {
      setTogglingId(null)
    }
  }

  const visibleUsers = users

  return (
    <div className="admin-page admin-workspace workspace-page">
      <PageHeader
        eyebrow="Quản trị hệ thống"
        title="Quản lý người dùng"
        description={`Xem tài khoản và quản lý quyền truy cập · ${totalElements.toLocaleString('vi-VN')} tài khoản`}
        action={
          <button type="button" onClick={fetchUsers} disabled={loading} className="btn-secondary">
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
            Làm mới
          </button>
        }
      />

      {message.text && (
        <div className="admin-feedback" role={message.type === 'error' ? 'alert' : 'status'}>
          {message.text}
        </div>
      )}

      {/* Command Filter Bar */}
      <div className="admin-ui-toolbar admin-ui-enter admin-ui-enter-1">
        <search className="admin-ui-search-box">
          <label htmlFor="admin-user-search" className="sr-only">
            Tìm kiếm người dùng
          </label>
          <Search size={15} className="admin-ui-search-icon" aria-hidden="true" />
          <input
            id="admin-user-search"
            type="search"
            className="input admin-ui-search-input"
            placeholder="Tìm theo tên hoặc email..."
            value={keyword}
            onChange={(e) => { setKeyword(e.target.value); setPage(0) }}
          />
          {keyword && (
            <button
              type="button"
              onClick={() => { setKeyword(''); setPage(0) }}
              aria-label="Xóa từ khóa"
              className="admin-ui-search-clear"
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </search>

        <div className="admin-ui-tabs" role="group" aria-label="Lọc theo vai trò">
          {[
            { id: 'ALL', label: 'Tất cả' },
            { id: 'ROLE_CANDIDATE', label: 'Ứng viên' },
            { id: 'ROLE_RECRUITER', label: 'Nhà tuyển dụng' },
            { id: 'ROLE_ADMIN', label: 'Quản trị' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => { setRoleFilter(tab.id); setPage(0) }}
              aria-pressed={roleFilter === tab.id}
              className="admin-ui-tab"
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="admin-ui-panel admin-table-frame admin-ui-enter admin-ui-enter-2">
        {loading ? (
          <div className="space-y-3 p-5" role="status">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="admin-ui-skel h-12 w-full" />
            ))}
          </div>
        ) : visibleUsers.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="Không có người dùng phù hợp"
              description={
                keyword || roleFilter !== 'ALL'
                  ? 'Thử thay đổi bộ lọc vai trò hoặc từ khóa tìm kiếm.'
                  : 'Chưa có tài khoản người dùng nào.'
              }
            />
          </div>
        ) : (
          <>
            <p className="admin-table-hint">Cuộn ngang để xem thêm cột và thao tác.</p>
            <div className="dashboard-scroll" tabIndex={0} role="region" aria-label="Danh sách người dùng">
              <table role="table" className="admin-table w-full min-w-[640px] text-left">
                <thead role="rowgroup">
                  <tr role="row">
                    <th role="columnheader" scope="col">ID</th>
                    <th role="columnheader" scope="col">Tài khoản</th>
                    <th role="columnheader" scope="col">Số điện thoại</th>
                    <th role="columnheader" scope="col">Vai trò</th>
                    <th role="columnheader" scope="col">Trạng thái</th>
                    <th role="columnheader" scope="col" className="text-right">Hành động</th>
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  {visibleUsers.map((u) => {
                    const isSelfOrAdmin =
                      u.email === currentUser?.email ||
                      u.id === currentUser?.id ||
                      u.role === 'ROLE_ADMIN'

                    return (
                      <tr role="row" key={u.id}>
                        <td role="cell" className="font-mono text-xs text-muted">
                          <span className="admin-cell-label" aria-hidden="true">ID</span>
                          <div>#{u.id}</div>
                        </td>
                        <th role="rowheader" scope="row" data-primary>
                          <div className="flex items-center gap-3">
                            <span
                              className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#e4ede0] text-xs font-bold text-[#2f5235]"
                              aria-hidden="true"
                            >
                              {(u.fullName || u.email || 'U').charAt(0).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <div className="font-semibold text-ink">
                                {u.fullName || 'Chưa cập nhật'}
                              </div>
                              <div className="text-xs font-normal text-muted">{u.email}</div>
                            </div>
                          </div>
                        </th>
                        <td role="cell">
                          <span className="admin-cell-label" aria-hidden="true">Số điện thoại</span>
                          <div>{u.phoneNumber || '—'}</div>
                        </td>
                        <td role="cell">
                          <span className="admin-cell-label" aria-hidden="true">Vai trò</span>
                          <div>
                            <StatusBadge label={roleLabel(u.role)} />
                          </div>
                        </td>
                        <td role="cell">
                          <span className="admin-cell-label" aria-hidden="true">Trạng thái</span>
                          <div>
                            <StatusBadge status={u.isActive ? 'ACTIVE' : 'LOCKED'} />
                          </div>
                        </td>
                        <td role="cell" className="text-right">
                          <span className="admin-cell-label" aria-hidden="true">Hành động</span>
                          <div>
                            {isSelfOrAdmin ? (
                              <span className="text-xs italic text-muted">—</span>
                            ) : (
                              <button
                                type="button"
                                disabled={togglingId === u.id}
                                onClick={() => handleToggleStatus(u.id)}
                                className={`admin-user-action inline-flex items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                                  u.isActive
                                    ? 'border-[#f0c2be] bg-[#fdf2f1] text-[#9c312a] hover:bg-[#fae2df]'
                                    : 'border-[#c2dfc8] bg-[#e7f3ea] text-[#275333] hover:bg-[#d6ebd9]'
                                }`}
                              >
                                {u.isActive ? (
                                  <UserX size={14} aria-hidden="true" />
                                ) : (
                                  <UserCheck size={14} aria-hidden="true" />
                                )}
                                {togglingId === u.id
                                  ? 'Đang xử lý...'
                                  : u.isActive
                                  ? 'Khóa'
                                  : 'Kích hoạt'}
                              </button>
                            )}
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
    </div>
  )
}
