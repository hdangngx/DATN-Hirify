import React, { useState, useEffect } from 'react'
import * as jobService from '../../services/jobService'
import JobCard from '../../components/JobCard'
import { Search, Loader2 } from 'lucide-react'

const AdminJobs = () => {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    fetchJobs()
  }, [])

  const fetchJobs = async () => {
    try {
      setLoading(true)

      // Kiểm tra linh hoạt các tên hàm có thể xuất hiện trong jobService
      let response = null
      if (typeof jobService.searchJobs === 'function') {
        response = await jobService.searchJobs({})
      } else if (typeof jobService.getAllJobs === 'function') {
        response = await jobService.getAllJobs()
      } else if (typeof jobService.getJobs === 'function') {
        response = await jobService.getJobs()
      } else if (typeof jobService.default === 'function') {
        response = await jobService.default()
      }

      // Chuẩn hóa dữ liệu trả về thành Mảng (Array)
      if (Array.isArray(response)) {
        setJobs(response)
      } else if (response && Array.isArray(response.content)) {
        setJobs(response.content)
      } else if (response && Array.isArray(response.data)) {
        setJobs(response.data)
      } else {
        setJobs([])
      }
    } catch (error) {
      console.error('Lỗi khi lấy danh sách công việc:', error)
      setJobs([])
    } finally {
      setLoading(false)
    }
  }

  const filteredJobs = jobs.filter((job) => {
    const title = job.title || job.jobTitle || ''
    return title.toLowerCase().includes(searchTerm.toLowerCase())
  })

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Quản lý Việc làm</h1>
          <p className="text-sm text-gray-500 mt-1">
            Danh sách tất cả tin tuyển dụng trong hệ thống
          </p>
        </div>

        {/* Thanh tìm kiếm */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Tìm kiếm vị trí công việc..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Danh sách việc làm */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-gray-500">
          <Loader2 className="w-6 h-6 animate-spin mr-2" />
          <span>Đang tải danh sách công việc...</span>
        </div>
      ) : filteredJobs.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredJobs.map((job, index) => (
            <JobCard key={job.id || index} job={job} />
          ))}
        </div>
      ) : (
        <div className="bg-white border border-dashed border-gray-300 rounded-xl p-12 text-center text-gray-500">
          Không tìm thấy công việc nào phù hợp.
        </div>
      )}
    </div>
  )
}

export default AdminJobs