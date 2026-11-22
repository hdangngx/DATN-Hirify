import { Link } from 'react-router'
import { useEffect, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import adminApi from '../../services/adminApi'

export default function AdminCategories() {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    adminApi.getCategories()
      .then((data) => {
        if (active) setCategories(Array.isArray(data) ? data : [])
      })
      .catch((err) => {
        if (active) setError(err?.response?.data?.message || 'Không thể tải danh sách ngành nghề.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  return (
    <div className="admin-page workspace-page">
      <PageHeader
        eyebrow="Quản trị hệ thống"
        title="Danh mục ngành nghề"
        description="Xem danh mục ngành nghề và số tin tuyển dụng đang đăng."
      />

      <p className="admin-feedback" data-kind="note">
        Danh mục ngành nghề chỉ để xem. <Link className="font-semibold underline" to="/admin/skills">Quản lý kỹ năng</Link>
      </p>

      {error && <div className="admin-feedback" role="alert">{error}</div>}

      <div className="card admin-table-frame overflow-hidden">
        {loading ? (
          <div className="admin-state" role="status">Đang tải ngành nghề...</div>
        ) : categories.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            {error ? 'Không thể hiển thị dữ liệu ngành nghề.' : 'Chưa có danh mục ngành nghề.'}
          </div>
        ) : (
          <>
            <p className="admin-table-hint">Cuộn ngang để xem thêm cột và thao tác.</p>
            <div className="dashboard-scroll" tabIndex={0} role="region" aria-label="Danh sách ngành nghề">
              <table role="table" className="admin-table admin-table--categories w-full min-w-[460px] text-left">
                <thead role="rowgroup" className="border-b bg-slate-50 text-slate-700">
                  <tr role="row">
                    <th role="columnheader" scope="col" className="p-4">Mã ngành</th>
                    <th role="columnheader" scope="col" className="p-4">Tên ngành nghề</th>
                    <th role="columnheader" scope="col" className="p-4 text-right">Tin đang tuyển</th>
                  </tr>
                </thead>
                <tbody role="rowgroup" className="divide-y text-slate-600">
                  {categories.map((item) => (
                    <tr role="row" key={item.code}>
                      <td role="cell" className="p-4 font-mono text-xs">
                        <span className="admin-cell-label" aria-hidden="true">Mã ngành</span>
                        <div>{item.code}</div>
                      </td>
                      <th role="rowheader" scope="row" data-primary className="p-4 font-semibold text-ink">{item.label}</th>
                      <td role="cell" className="p-4 text-right">
                        <span className="admin-cell-label" aria-hidden="true">Tin đang tuyển</span>
                        <div>{item.publishedJobs}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
