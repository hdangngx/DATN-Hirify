import { Briefcase, Building2, DollarSign, MapPin, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from "react-router";
import publicApi from '../../services/publicApi'

export default function PublicJobs() {
  const [jobs, setJobs] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)

  // Filter States
  const [keyword, setKeyword] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [location, setLocation] = useState('')

  useEffect(() => {
    fetchInitialData()
  }, [])

  async function fetchInitialData() {
    try {
      setLoading(true)
      const [jobsData, categoriesData] = await Promise.all([
        publicApi.getJobs(),
        publicApi.getCategories(),
      ])
      setJobs(jobsData?.content || jobsData || [])
      setCategories(categoriesData || [])
    } catch (err) {
      console.error('Lỗi khi tải danh sách việc làm:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = async (e) => {
    e.preventDefault()
    try {
      setLoading(true)
      const params = {}
      if (keyword) params.keyword = keyword
      if (categoryId) params.categoryId = categoryId
      if (location) params.location = location

      const searchResults = await publicApi.getJobs(params)
      setJobs(searchResults?.content || searchResults || [])
    } catch (err) {
      console.error('Lỗi khi tìm kiếm việc làm:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-8">
      {/* Thanh tìm kiếm & bộ lọc */}
      <section className="card p-6 bg-slate-900 text-white">
        <h1 className="text-2xl font-bold mb-4">Tìm kiếm công việc mơ ước của bạn</h1>
        <form onSubmit={handleSearch} className="grid gap-4 md:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-3.5 h-5 w-5 text-slate-400" />
            <input
              type="text"
              placeholder="Tiêu đề, từ khóa..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder-slate-400 focus:outline-none focus:border-jade-500"
            />
          </div>

          <div>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-jade-500"
            >
              <option value="">Tất cả danh mục</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <input
              type="text"
              placeholder="Địa điểm (Hà Nội, HCM...)"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder-slate-400 focus:outline-none focus:border-jade-500"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-jade-600 hover:bg-jade-500 text-white font-semibold rounded-xl transition duration-200"
          >
            Tìm kiếm
          </button>
        </form>
      </section>

      {/* Danh sách việc làm */}
      <section>
        <h2 className="text-xl font-bold text-ink mb-4">Danh sách tuyển dụng ({jobs.length})</h2>

        {loading ? (
          <div className="card p-8 text-center text-slate-500">Đang tải danh sách công việc...</div>
        ) : jobs.length === 0 ? (
          <div className="card p-8 text-center text-slate-500">Không tìm thấy công việc phù hợp.</div>
        ) : (
          <div className="grid gap-4">
            {jobs.map((job) => (
              <div
                key={job.id}
                className="card p-5 hover:border-jade-400 transition flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
              >
                <div className="space-y-2">
                  <Link to={`/jobs/${job.id}`} className="text-xl font-bold text-ink hover:text-jade-700">
                    {job.title}
                  </Link>

                  <div className="flex flex-wrap gap-4 text-sm text-slate-600">
                    <span className="flex items-center gap-1">
                      <Building2 size={16} /> {job.company?.name || 'Công ty bảo mật'}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin size={16} /> {job.location || 'Toàn quốc'}
                    </span>
                    {(job.salaryMin || job.salaryMax) && (
                      <span className="flex items-center gap-1 text-emerald-700 font-medium">
                        <DollarSign size={16} /> {job.salaryMin} - {job.salaryMax} USD
                      </span>
                    )}
                  </div>

                  {job.skills && job.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {job.skills.map((skill) => (
                        <span key={skill.id} className="bg-slate-100 text-slate-700 text-xs px-2.5 py-1 rounded-md">
                          {skill.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <Link
                  to={`/jobs/${job.id}`}
                  className="btn-primary shrink-0 self-end md:self-center"
                >
                  Xem chi tiết
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}