import { BriefcaseBusiness, Building2, MessageSquareText, MessagesSquare, UsersRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import StatCard from '../../components/StatCard'
import adminApi from '../../services/adminApi'

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState([])
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadDashboardData()
  }, [])

  async function loadDashboardData() {
    try {
      setLoading(true)
      // Tải song song: Thống kê số lượng, 5 người dùng mới nhất và 5 bài đăng mới nhất từ Backend CSDL
      const [statsData, usersData, jobsData] = await Promise.all([
        adminApi.getDashboardStats().catch(() => null),
        adminApi.getUsers({ page: 0, size: 5 }).catch(() => null),
        adminApi.getJobs({ page: 0, size: 5 }).catch(() => null),
      ])

      setStats(statsData)

      // Bóc tách dữ liệu người dùng an toàn đa tầng
      const userList =
        usersData?.content ||
        usersData?.data?.data?.content ||
        usersData?.data?.content ||
        (Array.isArray(usersData) ? usersData : [])
      setUsers(userList)

      // Bóc tách dữ liệu bài đăng an toàn đa tầng
      const jobList =
        jobsData?.content ||
        jobsData?.data?.data?.content ||
        jobsData?.data?.content ||
        (Array.isArray(jobsData) ? jobsData : [])
      setJobs(jobList)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Quản trị hệ thống"
        title="Tổng quan hệ thống"
        description="Theo dõi người dùng, doanh nghiệp, tin tuyển dụng và hoạt động trên nền tảng từ CSDL."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          icon={UsersRound}
          label="Người dùng"
          value={loading ? '...' : (stats?.totalUsers ?? 0)}
          hint={`Ứng viên: ${stats?.totalCandidates ?? 0} | HR: ${stats?.totalRecruiters ?? 0}`}
        />
        <StatCard
          icon={Building2}
          label="Doanh nghiệp"
          value={loading ? '...' : (stats?.totalCompanies ?? 0)}
          hint="Doanh nghiệp trong CSDL"
        />
        <StatCard
          icon={BriefcaseBusiness}
          label="Tin tuyển dụng"
          value={loading ? '...' : (stats?.totalJobs ?? 0)}
          hint="Tổng số tin đăng"
        />
        <StatCard
          icon={MessageSquareText}
          label="Hồ sơ ứng tuyển"
          value={loading ? '...' : (stats?.totalApplications ?? 0)}
          hint="Đơn ứng tuyển"
        />
        <StatCard
          icon={MessagesSquare}
          label="Lịch sử trò chuyện"
          value={loading ? '...' : (stats?.totalChatSessions ?? 0)}
          hint="Phiên trò chuyện AI"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="card min-w-0 p-4 sm:p-6">
          <h2 className="text-lg font-semibold text-ink">Người dùng mới (từ CSDL)</h2>
          <p className="mt-1 text-sm text-muted">Tài khoản vừa đăng ký trên hệ thống.</p>
          <div className="mt-4 divide-y divide-[#edf0eb]">
            {users.length === 0 ? (
              <p className="py-4 text-sm text-muted">Chưa có dữ liệu người dùng.</p>
            ) : (
              users.map((user) => (
                <div key={user.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1 py-3.5 sm:flex">
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-[#f1f3ef] text-sm font-semibold text-[#657063]">
                    {user.fullName ? user.fullName.slice(0, 2).toUpperCase() : 'US'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-medium text-ink">{user.fullName || 'Chưa đặt tên'}</p>
                    <p className="truncate text-sm text-muted">{user.email}</p>
                  </div>
                  <span className="col-start-2 justify-self-start rounded-md bg-[#f3f5f1] px-2.5 py-1 text-xs font-medium text-[#667064]">
                    {user.role || 'ROLE_CANDIDATE'}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="card min-w-0 p-4 sm:p-6">
          <h2 className="text-lg font-semibold text-ink">Tin tuyển dụng mới nhất</h2>
          <p className="mt-1 text-sm text-muted">Bài đăng thực tế từ Nhà tuyển dụng.</p>
          <div className="mt-4 divide-y divide-[#edf0eb]">
            {jobs.length === 0 ? (
              <p className="py-4 text-sm text-muted">Chưa có bài đăng tuyển dụng nào.</p>
            ) : (
              jobs.map((job) => (
                <div key={job.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1 py-3.5 sm:flex">
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-jade-50 text-sm font-semibold text-jade-700">
                    {job.company?.name ? job.company.name.slice(0, 1).toUpperCase() : 'J'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-medium text-ink">{job.title}</p>
                    <p className="truncate text-sm text-muted">{job.company?.name || 'Chưa gắn công ty'}</p>
                  </div>
                  <span className="col-start-2 text-xs text-muted">{job.status}</span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  )
}