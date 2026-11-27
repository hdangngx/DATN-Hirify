import { Briefcase, Users, FileText, UserCheck, Plus, Building2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import PageHeader from '../../components/PageHeader'
import StatCard from '../../components/StatCard'
import recruiterApi from '../../services/recruiterApi'
import { useCompany } from '../../context/CompanyContext'
import applicationApi from '../../services/applicationApi'
import CompanyApprovalGuard from '../../components/CompanyApprovalGuard'
import { collectPages, getRecruiterMetrics } from '../../utils/dataIntegrity'

export default function RecruiterDashboard() {
  const { company: selectedCompany, isApproved, reload } = useCompany()
  const [stats, setStats] = useState({
    openJobs: 0,
    newCandidates: 0,
    pendingReviews: 0,
    acceptedCandidates: 0,
  })
  const [company, setCompany] = useState(null)
  const [recentApplications, setRecentApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const requestId = useRef(0)
  useEffect(() => {
    loadDashboardData()
    return () => { requestId.current++ }
  }, [selectedCompany?.companyId, isApproved])

  async function loadDashboardData() {
    const id = ++requestId.current
    const isCurrent = () => id === requestId.current
    setLoading(true)
    setError('')
    if (!isApproved) {
      setCompany(selectedCompany || null)
      setRecentApplications([])
      setStats({
        openJobs: 0,
        newCandidates: 0,
        pendingReviews: 0,
        acceptedCandidates: 0,
      })
      setLoading(false)
      return
    }
    setCompany(selectedCompany || null)
    try {
      const companyId = selectedCompany?.companyId
      if (!companyId) throw new Error('Hãy tạo hoặc chọn công ty trước.')
      const [jobs, apps] = await Promise.all([
        collectPages((page, size) => recruiterApi.getCompanyJobs(companyId, page, size), { isCurrent }),
        collectPages((page, size) => applicationApi.getCompanyApplications(companyId, page, size), { isCurrent }),
      ])
      if (!isCurrent()) return
      setRecentApplications([...apps].sort((a,b) => (Date.parse(b.appliedAt) || 0) - (Date.parse(a.appliedAt) || 0)).slice(0,5))
      setStats(getRecruiterMetrics(jobs, apps))
    } catch (err) {
      if (isCurrent()) setError(err?.response?.data?.message || err.message || 'Không thể tải thống kê.')
    } finally {
      if (isCurrent()) setLoading(false)
    }
  }

  const { processedPercent, interviewRate: interviewPercent, acceptedPercent } = stats

  if (error && !loading) return (
    <div className="workspace-page space-y-4">
      <PageHeader title="Tổng quan tuyển dụng" />
      <div role="alert" className="card p-5 text-rose-700">{error}</div>
      <button type="button" className="btn-secondary" onClick={loadDashboardData}>Thử lại</button>
    </div>
  )

  return (
    <div className="workspace-page workspace-overview space-y-6">
      <PageHeader
        eyebrow="Nhà tuyển dụng"
        title="Tổng quan tuyển dụng"
        description="Theo dõi tin tuyển dụng và hồ sơ ứng viên của doanh nghiệp."
        action={
          isApproved ? (
            <Link
              to="/recruiter/jobs/new"
              className="btn-primary flex items-center gap-2 rounded-lg bg-[#42503d] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#344030]"
            >
              <Plus size={18} /> Đăng tin mới
            </Link>
          ) : null
        }
      />

      {!isApproved ? (
        <CompanyApprovalGuard
          company={selectedCompany}
          reload={reload}
          featureName="Đăng bài, Xem hồ sơ ứng viên và Thống kê"
        />
      ) : (
        <>
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">
              {error}
            </div>
          )}

      {/* Grid 4 Thẻ Thống Kê */}
      <div className="workspace-metrics">
        <StatCard
          icon={Briefcase}
          label="Tin đang mở"
          value={loading ? '...' : stats.openJobs}
          hint="Tin đang được xuất bản"
        />
        <StatCard
          icon={Users}
          label="Tổng hồ sơ"
          value={loading ? '...' : stats.newCandidates}
          hint="Tất cả hồ sơ đã nhận"
        />
        <StatCard
          icon={FileText}
          label="Chờ đánh giá"
          value={loading ? '...' : stats.pendingReviews}
          hint="Chờ xử lý hoặc xem xét"
        />
        <StatCard
          icon={UserCheck}
          label="Đã nhận"
          value={loading ? '...' : stats.acceptedCandidates}
          hint="Ứng viên đã được tuyển"
        />
      </div>

      {/* Grid 2 Cột Dưới */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Bảng ứng viên mới nhất (Chiếm 2/3) */}
        <div className="card rounded-xl border border-slate-200 bg-white p-4 sm:p-6 xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-x-3 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-bold text-ink">Ứng viên mới nhất</h3>
              <p className="text-xs text-slate-500">Hồ sơ ứng tuyển gần đây của công ty.</p>
            </div>
            <Link
              to="/recruiter/applications"
              className="text-xs font-semibold text-slate-700 hover:underline"
            >
              Xem tất cả
            </Link>
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-slate-500">Đang tải dữ liệu...</div>
          ) : recentApplications.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-500">
              Chưa có hồ sơ ứng tuyển.
            </div>
          ) : (
            <div className="dashboard-scroll workspace-scroll" tabIndex={0} role="region" aria-label="Ứng viên mới nhất">
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead className="border-b border-slate-100 text-xs font-semibold text-slate-500">
                  <tr>
                    <th scope="col" className="py-3 px-2">Ứng viên</th>
                    <th scope="col" className="py-3 px-2">Vị trí</th>
                    <th scope="col" className="py-3 px-2">Ngày nộp</th>
                    <th scope="col" className="py-3 px-2">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {recentApplications.map((app) => (
                    <tr key={app.id}>
                      <td className="py-3 px-2 font-semibold text-slate-900">
                        {app.candidateName || app.candidateEmail}
                      </td>
                      <td className="py-3 px-2">{app.jobTitle}</td>
                      <td className="py-3 px-2 text-xs text-slate-500">
                        {app.appliedAt ? new Date(app.appliedAt).toLocaleDateString('vi-VN') : '—'}
                      </td>
                      <td className="py-3 px-2">
                        <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                          {app.status || 'Chưa xác định'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Khối Hiệu quả tuyển dụng (Chiếm 1/3) */}
        <div className="workspace-insight card space-y-6 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
          <div>
            <h3 className="text-base font-bold text-ink">Hiệu quả tuyển dụng</h3>
            <p className="text-xs text-slate-500">Tính trực tiếp từ hồ sơ hiện tại</p>
          </div>
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-x-3 border-b border-slate-100 pb-2">
              <span className="text-slate-600">Hồ sơ đã xử lý</span>
              <span className="font-bold text-slate-900">{loading ? '...' : `${processedPercent}%`}</span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-3 border-b border-slate-100 pb-2">
              <span className="text-slate-600">Đang phỏng vấn / tổng hồ sơ</span>
              <span className="font-bold text-slate-900">{loading ? '...' : `${interviewPercent}%`}</span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-3 border-b border-slate-100 pb-2">
              <span className="text-slate-600">Đã nhận / tổng hồ sơ</span>
              <span className="font-bold text-slate-900">{loading ? '...' : `${acceptedPercent}%`}</span>
            </div>
          </div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
            <h4 className="text-xs font-bold text-slate-800">Trạng thái hiện tại</h4>
            <p className="mt-1 text-xs text-slate-500">
              {loading ? 'Đang tải...' : stats.pendingReviews > 0
                ? `Đang có ${stats.pendingReviews} hồ sơ cần xét duyệt.`
                : 'Không có hồ sơ nào đang chờ xử lý.'}
            </p>
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  )
}