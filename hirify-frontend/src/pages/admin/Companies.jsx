import React, { useState, useEffect } from 'react'
import { Building2, Search, Loader2 } from 'lucide-react'
import axios from 'axios'

const AdminCompanies = () => {
  const [companies, setCompanies] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filterText, setFilterText] = useState('')

  useEffect(() => {
    const fetchCompanies = async () => {
      try {
        setLoading(true)
        const token = localStorage.getItem('hirify_access_token')
        const response = await axios.get('http://localhost:8080/api/v1/companies', {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        })
        if (response.data && response.data.data) {
          setCompanies(response.data.data)
        } else {
          setCompanies([])
        }
      } catch (err) {
        console.error('Lỗi tải công ty:', err)
        setError(err.response?.data?.message || 'Chưa thể tải doanh nghiệp')
      } finally {
        setLoading(false)
      }
    }
    fetchCompanies()
  }, [])

  const filteredCompanies = companies.filter((c) =>
    c.name?.toLowerCase().includes(filterText.toLowerCase())
  )

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Quản lý Doanh nghiệp</h1>
          <p className="text-sm text-gray-500 mt-1">
            Quản lý và xác minh danh sách các công ty trên hệ thống
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Tìm tên công ty..."
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-gray-500">
          <Loader2 className="w-6 h-6 animate-spin mr-2" />
          <span>Đang tải dữ liệu doanh nghiệp...</span>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-600 uppercase">
                <th className="py-3 px-4">Doanh nghiệp</th>
                <th className="py-3 px-4">Địa chỉ</th>
                <th className="py-3 px-4">Quy mô</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {filteredCompanies.length > 0 ? (
                filteredCompanies.map((company) => (
                  <tr key={company.id} className="hover:bg-gray-50">
                    <td className="py-3 px-4 font-medium text-gray-900 flex items-center gap-3">
                      <div className="w-8 h-8 rounded bg-gray-100 flex items-center justify-center text-gray-500">
                        <Building2 className="w-4 h-4" />
                      </div>
                      {company.name}
                    </td>
                    <td className="py-3 px-4 text-gray-600">{company.address || 'N/A'}</td>
                    <td className="py-3 px-4 text-gray-600">{company.companySize || 'N/A'}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="3" className="py-12 text-center text-gray-500">
                    Chưa có dữ liệu doanh nghiệp nào.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default AdminCompanies