import { Briefcase, Users, FileText, UserCheck } from 'lucide-react'
import { useEffect, useState, useMemo } from 'react'
import PageHeader from '../../components/PageHeader'
import StatCard from '../../components/StatCard'
import recruiterApi from '../../services/recruiterApi'
import { useCompany } from '../../context/CompanyContext'
import applicationApi from '../../services/applicationApi'
import CompanyApprovalGuard from '../../components/CompanyApprovalGuard'

export default function RecruiterStatistics() {
  const { company: selectedCompany, isApproved, reload } = useCompany()
  const [company, setCompany] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [applications, setApplications] = useState([])
  const [stats, setStats] = useState({
    publishedJobs: 0,
    totalApplications: 0,
    interviewRate: 0,
    acceptedCandidates: 0,
    pending: 0,
    reviewing: 0,
    interview: 0,
    accepted: 0,
    rejected: 0,
  })

  useEffect(() => {
    loadCompanyStats()
  }, [selectedCompany?.companyId, isApproved])

  async function loadCompanyStats() {
    try {
      setLoading(true)
      setError('')
      if (!isApproved) {
        setCompany(selectedCompany)
        setLoading(false)
        return
      }
      if (!selectedCompany) {
        setCompany(null)
        setError('Hãy tạo hoặc chọn công ty trước.')
        return
      }
      setCompany(selectedCompany)
      const targetCompanyId = selectedCompany.companyId
      if (!targetCompanyId) {
        setError('Bạn chưa chọn công ty.')
        setLoading(false)
        return
      }

      // Tải tin tuyển dụng và hồ sơ ứng tuyển từ server
      const [jobsData, appsData] = await Promise.all([
        recruiterApi.getCompanyJobs(targetCompanyId, 0, 100).catch(() => null),
        applicationApi.getCompanyApplications(targetCompanyId, 0, 200).catch(() => null),
      ])

      const jobList = jobsData?.content || (Array.isArray(jobsData) ? jobsData : [])
      const appList = appsData?.content || (Array.isArray(appsData) ? appsData : [])
      setApplications(appList)

      const publishedCount = jobList.filter(j => j.status === 'PUBLISHED' || !j.status).length
      const totalApps = appList.length
      const pendingCount = appList.filter(a => a.status === 'PENDING').length
      const reviewingCount = appList.filter(a => a.status === 'REVIEWING').length
      const interviewCount = appList.filter(a => a.status === 'INTERVIEW').length
      const acceptedCount = appList.filter(a => a.status === 'ACCEPTED').length
      const rejectedCount = appList.filter(a => a.status === 'REJECTED').length

      const interviewRateCalc = totalApps > 0 ? Math.round((interviewCount / totalApps) * 100) : 0

      setStats({
        publishedJobs: publishedCount,
        totalApplications: totalApps,
        interviewRate: interviewRateCalc,
        acceptedCandidates: acceptedCount,
        pending: pendingCount,
        reviewing: reviewingCount,
        interview: interviewCount,
        accepted: acceptedCount,
        rejected: rejectedCount,
      })
    } catch (err) {
      console.error('Lỗi khi tải dữ liệu thống kê:', err)
      setError('Không thể tải dữ liệu thống kê. Vui lòng kiểm tra lại.')
    } finally {
      setLoading(false)
    }
  }

  // Tự động tính toán 12 tuần gần nhất và thống kê số lượng hồ sơ theo từng tuần
  const weeklyData = useMemo(() => {
    const weeks = []
    const now = new Date()

    // Tạo danh sách 12 tuần gần nhất (từ quá khứ đến hiện tại)
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now)
      d.setDate(d.getDate() - i * 7)

      // Tìm Ngày thứ Hai của tuần đó
      const dayOfWeek = d.getDay()
      const diffToMonday = d.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1)
      const monday = new Date(d.setDate(diffToMonday))
      monday.setHours(0, 0, 0, 0)

      const sunday = new Date(monday)
      sunday.setDate(sunday.getDate() + 6)
      sunday.setHours(23, 59, 59, 999)

      // Lọc các đơn ứng tuyển rơi vào khoảng thời gian của tuần này
      const count = applications.filter((app) => {
        if (!app.appliedAt) return false
        const appDate = new Date(app.appliedAt)
        return appDate >= monday && appDate <= sunday
      }).length

      const label = `${monday.getDate()}/${monday.getMonth() + 1}`
      weeks.push({ label, count, startDate: monday, endDate: sunday })
    }

    const maxCount = Math.max(...weeks.map((w) => w.count), 1)

    return weeks.map((w) => ({
      ...w,
      heightPercent: w.count > 0 ? Math.max(Math.round((w.count / maxCount) * 100), 10) : 0,
    }))
  }, [applications])

  return (
    <div className="workspace-page space-y-6">
      <PageHeader
        eyebrow="Phân tích"
        title="Thống kê tuyển dụng"
        description="Theo dõi hồ sơ và hiệu quả tuyển dụng dựa trên dữ liệu thực tế của công ty."
      />

      {!isApproved ? (
        <CompanyApprovalGuard
          company={selectedCompany}
          reload={reload}
          featureName="Báo cáo & Thống kê tuyển dụng"
        />
      ) : (
        <>
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">
              {error}
            </div>
          )}

      {/* Grid 4 Thẻ Thống Kê Chỉ Số */}
      <div className="workspace-metrics">
        <StatCard
          icon={Briefcase}
          label="Tin đang mở"
          value={loading ? '...' : stats.publishedJobs}
          hint="Tin đang được xuất bản"
        />
        <StatCard
          icon={Users}
          label="Tổng hồ sơ"
          value={loading ? '...' : stats.totalApplications}
          hint="Tất cả hồ sơ đã nhận"
        />
        <StatCard
          icon={FileText}
          label="Tỷ lệ phỏng vấn"
          value={loading ? '...' : `${stats.interviewRate}%`}
          hint="Trên tổng hồ sơ"
        />
        <StatCard
          icon={UserCheck}
          label="Đã nhận"
          value={loading ? '...' : stats.acceptedCandidates}
          hint="Ứng viên được tuyển"
        />
      </div>

      {/* Grid 2 Cột Dưới */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Biểu đồ Xu hướng ứng tuyển dạng Cột động (Chiếm 2/3) */}
        <div className="card rounded-xl border border-slate-200 bg-white p-4 sm:p-6 xl:col-span-2">
          <div className="mb-6 border-b border-slate-100 pb-4">
            <h3 className="text-base font-bold text-ink">Xu hướng ứng tuyển</h3>
            <p className="text-xs text-slate-500">Số hồ sơ nhận được trong 12 tuần gần nhất</p>
          </div>

          {loading ? (
            <div className="flex h-56 items-center justify-center text-sm text-slate-400">
              Đang tải dữ liệu biểu đồ...
            </div>
          ) : (
            <div className="dashboard-scroll workspace-scroll pt-6" tabIndex={0} role="region" aria-label="Biểu đồ xu hướng ứng tuyển">
              <div className="workspace-chart flex h-56 min-w-[520px] items-end justify-between border-b border-slate-200 px-2 pb-2 gap-2">
                {weeklyData.map((week, idx) => (
                  <div key={idx} className="workspace-chart-column relative flex flex-1 flex-col items-center h-full justify-end">
                    {/* Cột biểu đồ động */}
                    <div className="workspace-chart-track w-full max-w-[26px] flex items-end justify-center h-full">
                      <div
                        style={{ height: `${week.heightPercent}%` }}
                        className={`workspace-chart-bar w-full rounded-t ${
                          week.count > 0 ? 'bg-jade-700' : 'bg-transparent'
                        }`}
                      />
                    </div>
                    {/* Nhãn ngày tuần bên dưới */}
                    <span className="mt-2 text-[11px] font-medium text-slate-500">
                      {week.label}
                    </span>
                    <span className="workspace-chart-count" title={`${week.count} hồ sơ (${week.label})`}>{week.count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Khối Phân bổ trạng thái hồ sơ (Chiếm 1/3) */}
        <div className="workspace-insight card space-y-6 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
          <div>
            <h3 className="text-base font-bold text-ink">Trạng thái hồ sơ</h3>
            <p className="text-xs text-slate-500">Phân bổ hồ sơ hiện tại</p>
          </div>
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-600">Chờ xử lý</span>
              <span className="font-bold text-slate-900">{stats.pending}</span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-600">Đang xem xét</span>
              <span className="font-bold text-slate-900">{stats.reviewing}</span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-600">Phỏng vấn</span>
              <span className="font-bold text-slate-900">{stats.interview}</span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-600">Đã nhận</span>
              <span className="font-bold text-slate-900">{stats.accepted}</span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-600">Từ chối</span>
              <span className="font-bold text-slate-900">{stats.rejected}</span>
            </div>
          </div>
          <div className="pt-2 text-center text-xs text-slate-400">
            {stats.totalApplications === 0 ? 'Chưa có hồ sơ để thống kê.' : 'Dữ liệu được cập nhật tự động.'}
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  )
}