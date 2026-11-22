import { UserCheck, UserX } from 'lucide-react'
import { useEffect, useState } from 'react'
import StatusBadge from '../../components/StatusBadge'
import { roleLabel } from '../../utils/status'
import PageHeader from '../../components/PageHeader'
import Pagination from '../../components/Pagination'
import adminApi from '../../services/adminApi'
import { useAuth } from '../../context/AuthContext'

export default function AdminUsers() {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)
  const pageSize = 10
  const [message, setMessage] = useState({ type: '', text: '' })

  useEffect(() => {
    fetchUsers()
  }, [page])

  async function fetchUsers() {
    try {
      setLoading(true)
      const data = await adminApi.getUsers({ page, size: pageSize })
      const pageData = data?.content
        ? data
        : data?.data?.data || data?.data || data
      const content =
        pageData?.content ||
        (Array.isArray(data) ? data : [])
      const total = Number(pageData?.totalElements ?? pageData?.page?.totalElements ?? content.length)
      setUsers(content)
      setTotalPages(Number(pageData?.totalPages ?? pageData?.page?.totalPages ?? (total > 0 ? Math.ceil(total / pageSize) : 0)))
      setTotalElements(total)
    } catch (err) {
      setMessage({
        type: 'error',
        text: err?.response?.data?.message || 'Không thể lấy danh sách người dùng từ Server.',
      })
    } finally {
      setLoading(false)
    }
  }

  // Khóa / Mở khóa tài khoản người dùng
  const handleToggleStatus = async (userId) => {
    try {
      setMessage({ type: '', text: '' })
      await adminApi.toggleUserStatus(userId)
      setMessage({ type: 'success', text: 'Thao tác thay đổi trạng thái tài khoản thành công.' })
      fetchUsers()
    } catch (err) {
      setMessage({
        type: 'error',
        text: err?.response?.data?.message || 'Không thể thay đổi trạng thái tài khoản.',
      })
    }
  }

  return (
    <div className="admin-page workspace-page">
      <PageHeader
        eyebrow="Quản trị hệ thống"
        title="Quản lý người dùng"
        description="Xem tài khoản và quản lý quyền truy cập của ứng viên và nhà tuyển dụng."
      />

      {message.text && (
        <div
          className="admin-feedback" role={message.type === 'error' ? 'alert' : 'status'}
        >
          {message.text}
        </div>
      )}

      <div className="card admin-table-frame overflow-hidden">
        {loading ? (
          <div className="admin-state" role="status">Đang tải danh sách người dùng…</div>
        ) : (
          <>
            <p className="admin-table-hint">Cuộn ngang để xem thêm cột và thao tác.</p>
            <div className="dashboard-scroll" tabIndex={0} role="region" aria-label="Danh sách người dùng">
              <table role="table" className="admin-table w-full min-w-[610px] text-left">
                <thead role="rowgroup" className="bg-slate-50 border-b text-slate-700 font-semibold">
                  <tr role="row">
                    <th role="columnheader" scope="col" className="p-4">ID</th>
                    <th role="columnheader" scope="col" className="p-4">Họ và tên</th>
                    <th role="columnheader" scope="col" className="p-4">Email</th>
                    <th role="columnheader" scope="col" className="p-4">Số điện thoại</th>
                    <th role="columnheader" scope="col" className="p-4">Vai trò</th>
                    <th role="columnheader" scope="col" className="p-4">Trạng thái</th>
                    <th role="columnheader" scope="col" className="p-4 text-right">Hành động</th>
                  </tr>
                </thead>
                <tbody role="rowgroup" className="divide-y text-slate-600">
                  {users.length === 0 ? (
                    <tr role="row">
                      <td role="cell" data-empty colSpan="7" className="p-6 text-center text-slate-500">
                        Chưa có tài khoản người dùng.
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => {
                      const isSelfOrAdmin =
                        u.email === currentUser?.email ||
                        u.id === currentUser?.id ||
                        u.role === 'ROLE_ADMIN'

                      return (
                        <tr role="row" key={u.id} className="hover:bg-slate-50">
                          <td role="cell" className="p-4 font-medium">
                            <span className="admin-cell-label" aria-hidden="true">ID</span>
                            <div>{u.id}</div>
                          </td>
                          <th role="rowheader" scope="row" data-primary className="p-4 font-semibold text-ink">{u.fullName || 'Chưa cập nhật'}</th>
                          <td role="cell" className="p-4">
                            <span className="admin-cell-label" aria-hidden="true">Email</span>
                            <div>{u.email}</div>
                          </td>
                          <td role="cell" className="p-4">
                            <span className="admin-cell-label" aria-hidden="true">Số điện thoại</span>
                            <div>{u.phoneNumber || '—'}</div>
                          </td>
                          <td role="cell" className="p-4">
                            <span className="admin-cell-label" aria-hidden="true">Vai trò</span>
                            <div><StatusBadge label={roleLabel(u.role)} /></div>
                          </td>
                          <td role="cell" className="p-4">
                            <span className="admin-cell-label" aria-hidden="true">Trạng thái</span>
                            <div><StatusBadge status={u.isActive ? 'ACTIVE' : 'LOCKED'} /></div>
                          </td>
                          <td role="cell" className="p-4 text-right">
                            <span className="admin-cell-label" aria-hidden="true">Hành động</span>
                            <div>{isSelfOrAdmin ? (
                              <span className="text-xs text-slate-400 italic font-medium">—</span>
                            ) : (
                              <button
                                onClick={() => handleToggleStatus(u.id)}
                                className={`admin-user-action inline-flex items-center gap-1 text-xs font-semibold px-3 rounded-lg border transition-colors ${
                                  u.isActive
                                    ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                    : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                }`}
                              >
                                {u.isActive ? <UserX size={14} /> : <UserCheck size={14} />}
                                {u.isActive ? 'Khóa' : 'Kích hoạt'}
                              </button>
                            )}</div>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <Pagination
        page={page}
        totalPages={totalPages}
        totalElements={totalElements}
        pageSize={pageSize}
        onPageChange={setPage}
      />
    </div>
  )
}
