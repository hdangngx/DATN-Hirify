import React, { useState, useEffect } from 'react'
import companyService from '../../services/companyService'
import { companies as mockCompanies } from '../../data/mockData'

const Companies = () => {
  const [companies, setCompanies] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')

  const fetchCompanies = async (keyword = '') => {
    try {
      setLoading(true)
      setError(null)

      const params = {}
      if (keyword.trim()) {
        params.keyword = keyword.trim()
      }

      // Gọi service lấy danh sách công ty
      const res = await companyService.getCompanies(params)

      // Chuẩn hóa dữ liệu mảng (hỗ trợ PageImpl Spring Boot, List, hoặc wrapper Object)
      let list = []
      if (Array.isArray(res)) {
        list = res
      } else if (res && Array.isArray(res.content)) {
        list = res.content
      } else if (res && Array.isArray(res.data)) {
        list = res.data
      } else {
        list = mockCompanies
      }
      setCompanies(list)
    } catch (err) {
      console.error('Lỗi tải danh sách công ty:', err)
      // Khi Backend 500, tự động fallback về dữ liệu mock để UI không bị đứt gãy
      setCompanies(mockCompanies)
      setError('Không thể kết nối danh sách doanh nghiệp từ máy chủ backend. Đang hiển thị dữ liệu tạm thời.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCompanies()
  }, [])

  const handleSearch = (e) => {
    e.preventDefault()
    fetchCompanies(searchTerm)
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Banner / Tìm kiếm */}
      <div className="bg-gray-50 rounded-2xl p-8 mb-8">
        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
          Doanh nghiệp
        </span>
        <h1 className="text-3xl font-bold text-gray-900 mt-2 mb-3">
          Khám phá nơi bạn muốn làm việc
        </h1>
        <p className="text-gray-600 mb-6">
          Tìm hiểu doanh nghiệp, quy mô, địa điểm và các cơ hội tuyển dụng đang có trên Hirify.
        </p>
        <form onSubmit={handleSearch} className="flex gap-3 max-w-2xl">
          <input
            type="text"
            placeholder="Nhập tên công ty..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
          />
          <button
            type="submit"
            className="px-6 py-3 bg-emerald-800 text-white font-medium rounded-xl hover:bg-emerald-900 transition-colors"
          >
            Tìm kiếm
          </button>
        </form>
      </div>

      {/* Tiêu đề danh sách */}
      <div className="mb-6">
        <h2 className="text-xl font-bold text-gray-900">Danh sách doanh nghiệp</h2>
        <p className="text-sm text-gray-500">Các doanh nghiệp đang hoạt động trên Hirify.</p>
      </div>

      {loading && (
        <div className="text-center py-12 text-gray-500">Đang tải danh sách công ty...</div>
      )}

      {error && (
        <div className="p-4 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl mb-6">
          <p className="font-semibold">Thông báo máy chủ</p>
          <p className="text-sm">{error}</p>
        </div>
      )}

      {!loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {companies.length > 0 ? (
            companies.map((company) => (
              <div
                key={company.id || company.companyId}
                className="p-6 border border-gray-200 rounded-2xl bg-white hover:shadow-md transition-shadow"
              >
                <div className="flex items-center gap-4 mb-4">
                  {company.logoUrl ? (
                    <img
                      src={company.logoUrl}
                      alt={company.name}
                      className="w-14 h-14 rounded-xl object-cover border"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-emerald-100 text-emerald-800 font-bold text-xl flex items-center justify-center border">
                      {company.logo || company.name?.charAt(0).toUpperCase() || 'C'}
                    </div>
                  )}
                  <div>
                    <h3 className="font-bold text-lg text-gray-900">{company.name}</h3>
                    <p className="text-sm text-gray-500">
                      {company.industry || company.companySize || company.employees || 'Đang cập nhật'}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-gray-600 line-clamp-2 mb-4">
                  {company.description || 'Chưa có mô tả.'}
                </p>
                <div className="flex justify-between items-center text-xs text-gray-500 border-t pt-3">
                  <span>📍 {company.location || company.address || 'Toàn quốc'}</span>
                  <span>💼 {company.activeJobsCount || company.jobs || 0} việc làm</span>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-full text-center py-12 text-gray-500">
              Không tìm thấy doanh nghiệp nào.
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default Companies