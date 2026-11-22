import { Shield, UserCheck, UserX } from 'lucide-react'
import { useEffect, useState } from 'react'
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
    <div className="space-y-6">
      <PageHeader
        eyebrow="Quản trị hệ thống"
        title="Quản lý Người dùng"
        description="Danh sách tài khoản Ứng viên, Nhà tuyển dụng và Quản trị viên lấy trực tiếp từ CSDL."
      />

      {message.text && (
        <div
          className={`rounded-xl border p-4 text-base font-medium ${
            message.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Đang tải danh sách người dùng từ CSDL...</div>
        ) : (
          <div className="dashboard-scroll" tabIndex={0} role="region" aria-label="Danh sách người dùng">
            <table className="w-full min-w-[610px] text-left text-sm">
              <thead className="bg-slate-50 border-b text-slate-700 font-semibold">
                <tr>
                  <th scope="col" className="p-4">ID</th>
                  <th scope="col" className="p-4">Họ và tên</th>
                  <th scope="col" className="p-4">Email</th>
                  <th scope="col" className="p-4">Số điện thoại</th>
                  <th scope="col" className="p-4">Vai trò (Role)</th>
                  <th scope="col" className="p-4">Trạng thái</th>
                  <th scope="col" className="p-4 text-right">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y text-slate-600">
                {users.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="p-6 text-center text-slate-500">
                      Chưa có người dùng nào trong cơ sở dữ liệu.
                    </td>
                  </tr>
                ) : (
                  users.map((u) => {
                    const isSelfOrAdmin =
                      u.email === currentUser?.email ||
                      u.id === currentUser?.id ||
                      u.role === 'ROLE_ADMIN'

                    return (
                      <tr key={u.id} className="hover:bg-slate-50">
                        <td className="p-4 font-medium">{u.id}</td>
                        <td className="p-4 font-semibold text-ink">{u.fullName || 'Chưa cập nhật'}</td>
                        <td className="p-4">{u.email}</td>
                        <td className="p-4">{u.phoneNumber || '—'}</td>
                        <td className="p-4">
                          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                            <Shield size={12} /> {u.role}
                          </span>
                        </td>
                        <td className="p-4">
                          {u.isActive ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md">
                              Hoạt động
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 bg-rose-50 px-2 py-1 rounded-md">
                              Bị khóa
                            </span>
                          )}
                        </td>
                        <td className="p-4 text-right">
                          {isSelfOrAdmin ? (
                            <span className="text-xs text-slate-400 italic font-medium">—</span>
                          ) : (
                            <button
                              onClick={() => handleToggleStatus(u.id)}
                              className={`inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg border transition ${
                                u.isActive
                                  ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                  : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              }`}
                            >
                              {u.isActive ? <UserX size={14} /> : <UserCheck size={14} />}
                              {u.isActive ? 'Khóa' : 'Kích hoạt'}
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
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