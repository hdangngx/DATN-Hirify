import { Briefcase, Plus, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import PageHeader from '../../components/PageHeader'
import recruiterApi from '../../services/recruiterApi'

export default function RecruiterJobs() {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [companyId, setCompanyId] = useState(null)

  useEffect(() => {
    initCompanyAndJobs()
  }, [])

  async function initCompanyAndJobs() {
    try {
      setLoading(true)
      setError('')
      const companies = await recruiterApi.getMyCompanies()
      if (!companies || companies.length === 0) {
        setError('Bạn chưa chọn hoặc chưa tạo công ty. Vui lòng tạo công ty trước.')
        setLoading(false)
        return
      }
      const currentCompany = companies[0]
      const targetCompanyId = currentCompany.companyId || currentCompany.id
      setCompanyId(targetCompanyId)

      const jobsData = await recruiterApi.getCompanyJobs(targetCompanyId)
      setJobs(jobsData?.content || (Array.isArray(jobsData) ? jobsData : []))
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách công việc. Vui lòng thử lại sau!')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Nhà tuyển dụng"
        title="Quản lý tin tuyển dụng"
        description="Xem danh sách tin đăng, chỉnh sửa nội dung hoặc thay đổi trạng thái tuyển dụng."
        action={
          companyId ? (
            <Link to="/recruiter/jobs/new" className="btn-primary flex items-center gap-2">
              <Plus size={18} /> Đăng tin mới
            </Link>
          ) : null
        }
      />

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-base font-medium text-rose-800">
          {error}
        </div>
      )}

      {!error && (
        <div className="card overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-slate-500">Đang tải danh sách công việc...</div>
          ) : jobs.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              Công ty của bạn chưa có tin tuyển dụng nào.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-slate-50 font-semibold text-slate-700">
                  <tr>
                    <th className="p-4">Tiêu đề công việc</th>
                    <th className="p-4">Địa điểm</th>
                    <th className="p-4">Hình thức</th>
                    <th className="p-4">Trạng thái</th>
                    <th className="p-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-slate-600">
                  {jobs.map((job) => (
                    <tr key={job.id} className="hover:bg-slate-50">
                      <td className="p-4 font-semibold text-ink">{job.title}</td>
                      <td className="p-4">{job.location || '—'}</td>
                      <td className="p-4">{job.jobType || '—'}</td>
                      <td className="p-4">
                        <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                          {job.status}
                        </span>
                      </td>
                      <td className="p-4 text-right space-x-2">
                        <Link
                          to={`/recruiter/jobs/${job.id}/edit`}
                          className="inline-flex items-center text-xs font-semibold text-jade-700 hover:underline"
                        >
                          Chỉnh sửa
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}