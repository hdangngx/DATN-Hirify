import { ArrowUpRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import { Link } from 'react-router'
import StatusBadge from '../../components/StatusBadge'
import { roleLabel } from '../../utils/status'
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

  const formatCount = (value) => value == null ? '—' : value.toLocaleString('vi-VN')

  return (
    <div className="admin-page workspace-page">
      <PageHeader
        eyebrow="Quản trị hệ thống"
        title="Tổng quan tuyển dụng"
        description="Theo dõi tài khoản, doanh nghiệp và hoạt động tuyển dụng trên Hirify."
      />

      <dl className="admin-metrics" aria-busy={loading} aria-label="Số liệu hệ thống">
        <div className="card admin-metric admin-metric--lead">
          <dt>Người dùng</dt>
          <dd>{formatCount(stats?.totalUsers)}</dd>
          <dd className="admin-metric-breakdown">
            <span>Ứng viên: {formatCount(stats?.totalCandidates)}</span>
            <span>Nhà tuyển dụng: {formatCount(stats?.totalRecruiters)}</span>
          </dd>
        </div>
        {[
          ['Doanh nghiệp', stats?.totalCompanies],
          ['Tin tuyển dụng', stats?.totalJobs],
          ['Hồ sơ ứng tuyển', stats?.totalApplications],
          ['Phiên trợ lý AI', stats?.totalChatSessions],
        ].map(([label, value]) => (
          <div className="card admin-metric" key={label}>
            <dt>{label}</dt>
            <dd>{formatCount(value)}</dd>
          </div>
        ))}
      </dl>
      {!loading && !stats && <p className="admin-feedback" role="alert">Không thể tải số liệu tổng quan.</p>}

      <div className="admin-activity">
        <ActivityPanel title="Người dùng mới" to="/admin/users" linkText="Quản lý người dùng"
          loading={loading} empty={users.length === 0} emptyText="Chưa có người dùng mới">
          {users.map((user) => (
            <li key={user.id} className="admin-activity-row">
              <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                <p className="font-semibold">{user.fullName || 'Chưa đặt tên'}</p>
                <p className="text-muted">{user.email}</p>
              </div>
              <StatusBadge label={roleLabel(user.role || 'ROLE_CANDIDATE')} />
            </li>
          ))}
        </ActivityPanel>
        <ActivityPanel title="Tin tuyển dụng mới" to="/admin/jobs" linkText="Kiểm duyệt tin"
          loading={loading} empty={jobs.length === 0} emptyText="Chưa có tin tuyển dụng mới">
          {jobs.map((job) => (
            <li key={job.id} className="admin-activity-row">
              <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                <p className="font-semibold">{job.title}</p>
                <p className="text-muted">{job.company?.name || 'Chưa gắn công ty'}</p>
              </div>
              <StatusBadge status={job.status} />
            </li>
          ))}
        </ActivityPanel>
      </div>
    </div>
  )
}

function ActivityPanel({ title, to, linkText, loading, empty, emptyText, children }) {
  return (
    <section className="card admin-activity-panel">
      <div className="admin-activity-title">
        <h2>{title}</h2>
        <Link to={to} viewTransition>{linkText} <ArrowUpRight size={14} aria-hidden="true" /></Link>
      </div>
      {loading ? <p className="admin-state" role="status">Đang tải…</p>
        : empty ? <p className="admin-state">{emptyText}</p>
        : <ul>{children}</ul>}
    </section>
  )
}
