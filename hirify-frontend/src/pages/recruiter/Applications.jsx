import { Search } from 'lucide-react'
import { useEffect, useState, useMemo } from 'react'
import PageHeader from '../../components/PageHeader'
import recruiterApi from '../../services/recruiterApi'
import applicationApi from '../../services/applicationApi'

export default function RecruiterApplications() {
  const [company, setCompany] = useState(null)
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Trạng thái cho bộ lọc
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedJob, setSelectedJob] = useState('ALL')
  const [selectedStatus, setSelectedStatus] = useState('ALL')

  useEffect(() => {
    loadCompanyAndApplications()
  }, [])

  async function loadCompanyAndApplications() {
    try {
      setLoading(true)
      setError('')
      const companies = await recruiterApi.getMyCompanies()

      if (!companies || companies.length === 0) {
        setCompany(null)
        setError('Bạn chưa chọn công ty.')
        setLoading(false)
        return
      }

      const myCompany = companies[0]
      setCompany(myCompany)
      const targetCompanyId = myCompany.companyId || myCompany.id

      if (!targetCompanyId) {
        setError('Bạn chưa chọn công ty.')
        setLoading(false)
        return
      }

      // Tải danh sách đơn ứng tuyển của công ty từ API
      const res = await applicationApi.getCompanyApplications(targetCompanyId)
      const appList = res?.content || (Array.isArray(res) ? res : [])
      setApplications(appList)
    } catch (err) {
      console.error('Lỗi khi tải danh sách ứng viên:', err)
      setError('Không thể tải danh sách ứng viên. Vui lòng thử lại sau.')
    } finally {      setLoading(false)
    }
  }

  // Danh sách các vị trí công việc duy nhất phục vụ Dropdown lọc vị trí
  const jobOptions = useMemo(() => {
    const jobs = applications.map((a) => a.jobTitle).filter(Boolean)
    return Array.from(new Set(jobs))
  }, [applications])

  // Lọc dữ liệu hiển thị theo Từ khóa, Vị trí và Trạng thái
  const filteredApplications = useMemo(() => {
    return applications.filter((app) => {
      const matchSearch =
        !searchTerm.trim() ||
        (app.candidateName && app.candidateName.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (app.candidateEmail && app.candidateEmail.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (app.jobTitle && app.jobTitle.toLowerCase().includes(searchTerm.toLowerCase()))

      const matchJob = selectedJob === 'ALL' || app.jobTitle === selectedJob
      const matchStatus = selectedStatus === 'ALL' || app.status === selectedStatus

      return matchSearch && matchJob && matchStatus
    })
  }, [applications, searchTerm, selectedJob, selectedStatus])

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Hồ sơ tuyển dụng"
        title="Ứng viên"
        description="Xem hồ sơ ứng viên và cập nhật trạng thái theo quy trình tuyển dụng."
      />

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">
          {error}
        </div>
      )}

      <div className="card rounded-xl border border-slate-200 bg-white p-6">
        {/* Thanh tìm kiếm và bộ lọc */}
        <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Tên ứng viên, email, vị trí..."
              className="w-full rounded-lg border border-slate-200 pl-10 pr-4 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 focus:border-emerald-500 focus:outline-none"
              value={selectedJob}
              onChange={(e) => setSelectedJob(e.target.value)}
            >
              <option value="ALL">Tất cả vị trí</option>
              {jobOptions.map((job) => (
                <option key={job} value={job}>
                  {job}
                </option>
              ))}
            </select>

            <select
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 focus:border-emerald-500 focus:outline-none"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="PENDING">Chờ xử lý</option>
              <option value="REVIEWING">Đang xem xét</option>
              <option value="INTERVIEW">Phỏng vấn</option>
              <option value="ACCEPTED">Đã nhận</option>
              <option value="REJECTED">Từ chối</option>
            </select>
          </div>
        </div>

        {/* Bảng danh sách ứng viên */}
        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Đang tải danh sách ứng viên...
          </div>
        ) : filteredApplications.length === 0 ? (
          <div className="py-16 text-center text-sm text-slate-500">
            Chưa có hồ sơ ứng tuyển.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 font-semibold text-slate-700">
                <tr>
                  <th className="p-4">Ứng viên</th>
                  <th className="p-4">Vị trí</th>
                  <th className="p-4">Kinh nghiệm</th>
                  <th className="p-4">Trạng thái</th>
                  <th className="p-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-600">
                {filteredApplications.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50">
                    <td className="p-4 font-semibold text-slate-900">
                      <div>{app.candidateName || app.candidateEmail}</div>
                      {app.candidateEmail && (
                        <div className="text-xs font-normal text-slate-400">{app.candidateEmail}</div>
                      )}
                    </td>
                    <td className="p-4">{app.jobTitle}</td>
                    <td className="p-4">
                      {app.candidateExperienceYears != null
                        ? `${app.candidateExperienceYears} năm`
                        : '—'}
                    </td>
                    <td className="p-4">
                      <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                        {app.status || 'PENDING'}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      {app.resumeUrl ? (
                        <a
                          href={app.resumeUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-semibold text-emerald-700 hover:underline"
                        >
                          Xem CV
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">Không có CV</span>
                      )}
                    </td>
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