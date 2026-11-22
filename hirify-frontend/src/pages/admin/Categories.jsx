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
    <div className="space-y-6">
      <PageHeader
        eyebrow="Quản trị hệ thống"
        title="Danh mục ngành nghề"
        description="Các ngành nghề chính thức đang được hỗ trợ trong hệ thống và số tin tuyển dụng đã xuất bản."
      />

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
        Danh mục ngành nghề hiện được định nghĩa trong backend (JobCategory).
        Để thêm hoặc đổi ngành nghề cần cập nhật backend; trang này không tạo hay xóa kỹ năng.
        Bạn có thể quản lý kỹ năng riêng tại mục Kỹ năng.
      </div>

      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-800">{error}</div>}

      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Đang tải ngành nghề...</div>
        ) : categories.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            {error ? 'Không thể hiển thị dữ liệu ngành nghề.' : 'Chưa có danh mục ngành nghề.'}
          </div>
        ) : (
          <div className="dashboard-scroll" tabIndex={0} role="region" aria-label="Danh sách ngành nghề">
            <table className="w-full min-w-[460px] text-left text-sm">
              <thead className="border-b bg-slate-50 text-slate-700">
                <tr>
                  <th scope="col" className="p-4">Mã ngành</th>
                  <th scope="col" className="p-4">Tên ngành nghề</th>
                  <th scope="col" className="p-4 text-right">Tin đang tuyển</th>
                </tr>
              </thead>
              <tbody className="divide-y text-slate-600">
                {categories.map((item) => (
                  <tr key={item.code}>
                    <td className="p-4 font-mono text-xs">{item.code}</td>
                    <td className="p-4 font-semibold text-ink">{item.label}</td>
                    <td className="p-4 text-right">{item.publishedJobs}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
