import { Building2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import adminAxios from '../../services/adminApi'

export default function AdminCompanies() {
  const [companies, setCompanies] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchCompanies()
  }, [])

  async function fetchCompanies() {
    try {
      setLoading(true)
      // Gọi API lấy danh sách doanh nghiệp thực tế từ DB
      const res = await adminAxios.getCompanies ? adminAxios.getCompanies() : []
      setCompanies(Array.isArray(res) ? res : res?.content || [])
    } catch {
      setCompanies([])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Quản trị hệ thống"
        title="Quản lý Doanh nghiệp"
        description="Danh sách các công ty/doanh nghiệp đã tạo tài khoản trên hệ thống."
      />

      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Đang tải danh sách công ty...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b text-slate-700 font-semibold">
                <tr>
                  <th className="p-4">ID</th>
                  <th className="p-4">Tên công ty</th>
                  <th className="p-4">Website</th>
                  <th className="p-4">Địa điểm</th>
                  <th className="p-4">Quy mô</th>
                </tr>
              </thead>
              <tbody className="divide-y text-slate-600">
                {companies.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="p-6 text-center text-slate-500">
                      Chưa có doanh nghiệp nào đăng ký trong cơ sở dữ liệu.
                    </td>
                  </tr>
                ) : (
                  companies.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="p-4 font-medium">{c.id}</td>
                      <td className="p-4 font-semibold text-ink flex items-center gap-2">
                        <Building2 size={16} className="text-slate-400" />
                        {c.name}
                      </td>
                      <td className="p-4">{c.website || '—'}</td>
                      <td className="p-4">{c.location || '—'}</td>
                      <td className="p-4">{c.companySize || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}