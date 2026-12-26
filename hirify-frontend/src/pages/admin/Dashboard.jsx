import {
  Activity,
  ArrowUpRight,
  Bot,
  BriefcaseBusiness,
  Building2,
  FolderKanban,
  RefreshCw,
  ShieldAlert,
  UsersRound,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
import adminApi from '../../services/adminApi'
import { roleLabel } from '../../utils/status'
import './admin-pages.css'

function AnimatedCount({ value, loading }) {
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    if (loading || value == null) return
    const target = Number(value)
    if (!Number.isFinite(target)) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced || target === 0) {
      setDisplay(target)
      return
    }

    let rafId
    const duration = 420
    const start = performance.now()
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(Math.round(target * eased))
      if (progress < 1) rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [value, loading])

  if (value == null) return '—'
  return display.toLocaleString('vi-VN')
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState([])
  const [jobs, setJobs] = useState([])
  const [pendingJobs, setPendingJobs] = useState([])
  const [pendingJobsCount, setPendingJobsCount] = useState(null)
  const [pendingCompaniesCount, setPendingCompaniesCount] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeSegment, setActiveSegment] = useState(null)

  useEffect(() => {
    loadDashboardData()
  }, [])

  async function loadDashboardData() {
    try {
      setLoading(true)
      setError('')
      const [statsData, usersData, jobsData, pendingJobsData, pendingCompaniesRes] =
        await Promise.all([
          adminApi.getDashboardStats(),
          adminApi.getUsers({ page: 0, size: 5 }),
          adminApi.getJobs({ page: 0, size: 5 }),
          adminApi.getJobs({ page: 0, size: 5, status: 'PENDING_APPROVAL' }),
          adminApi.getCompanies({ page: 0, size: 1, status: 'PENDING' }),
        ])

      setStats(statsData)

      const userList =
        usersData?.content ||
        usersData?.data?.data?.content ||
        usersData?.data?.content ||
        (Array.isArray(usersData) ? usersData : [])
      setUsers(userList)

      const jobList =
        jobsData?.content ||
        jobsData?.data?.data?.content ||
        jobsData?.data?.content ||
        (Array.isArray(jobsData) ? jobsData : [])
      setJobs(jobList)

      const pJobsList =
        pendingJobsData?.content ||
        pendingJobsData?.data?.data?.content ||
        pendingJobsData?.data?.content ||
        (Array.isArray(pendingJobsData) ? pendingJobsData : [])
      setPendingJobs(pJobsList)

      const pJobsTotal =
        pendingJobsData?.totalElements ??
        pendingJobsData?.data?.data?.totalElements ??
        pendingJobsData?.data?.totalElements
      setPendingJobsCount(pJobsTotal != null ? Number(pJobsTotal) : null)

      const compPayload =
        pendingCompaniesRes?.data?.data?.content
          ? pendingCompaniesRes.data.data
          : pendingCompaniesRes?.data?.data || pendingCompaniesRes?.data
      const pCompTotal = compPayload?.totalElements ?? compPayload?.page?.totalElements
      setPendingCompaniesCount(pCompTotal != null ? Number(pCompTotal) : null)
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Không thể tải số liệu quản trị.')
    } finally {
      setLoading(false)
    }
  }

  const userSegments = useMemo(() => {
    if (!stats) return []
    const total = Number(stats.totalUsers || 0)
    const candidates = Number(stats.totalCandidates || 0)
    const recruiters = Number(stats.totalRecruiters || 0)
    const admins =
      stats.totalAdmins != null
        ? Number(stats.totalAdmins)
        : Math.max(0, total - candidates - recruiters)

    const items = [
      { id: 'candidates', label: 'Ứng viên', count: candidates, color: '#2f5235' },
      { id: 'recruiters', label: 'Nhà tuyển dụng', count: recruiters, color: '#5ea86b' },
      { id: 'admins', label: 'Quản trị viên', count: admins, color: '#a3b8a6' },
    ]
    return items.map((item) => ({
      ...item,
      pct: total > 0 ? Math.round((item.count / total) * 100) : 0,
    }))
  }, [stats])

  if (error && !loading) return <div className="workspace-page space-y-4"><PageHeader title="Tổng quan hệ thống" /><div role="alert" className="card p-5">{error}</div><button className="btn-secondary" onClick={loadDashboardData}>Thử lại</button></div>

  return (
    <div className="admin-page admin-workspace workspace-page">
      <PageHeader
        eyebrow="Trung tâm điều hành"
        title="Tổng quan hệ thống"
        description="Giám sát tài khoản, hàng đợi kiểm duyệt và hoạt động tuyển dụng thời gian thực."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadDashboardData}
              disabled={loading}
              className="btn-secondary"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
              Làm mới
            </button>
            <Link to="/admin/jobs" viewTransition className="btn-primary">
              <ShieldAlert size={15} aria-hidden="true" />
              Hàng đợi kiểm duyệt
            </Link>
          </div>
        }
      />

      {/* ══════════════ KPI TELEMETRY STRIP ══════════════ */}
      <dl
        className="admin-ui-kpi-grid admin-ui-enter admin-ui-enter-1"
        aria-busy={loading}
        aria-label="Số liệu hệ thống"
      >
        <div className="admin-ui-kpi admin-ui-kpi--lead">
          <div className="admin-ui-kpi-head">
            <dt className="admin-ui-kpi-label">Tổng người dùng</dt>
            <span className="admin-ui-kpi-icon" aria-hidden="true">
              <UsersRound size={16} />
            </span>
          </div>
          <dd className="admin-ui-kpi-val">
            <AnimatedCount value={stats?.totalUsers} loading={loading} />
          </dd>
          <dd className="admin-ui-kpi-foot">
            <span>
              Ứng viên:{' '}
              <strong>
                {stats?.totalCandidates != null
                  ? stats.totalCandidates.toLocaleString('vi-VN')
                  : '—'}
              </strong>
            </span>
            <span>
              Nhà tuyển dụng:{' '}
              <strong>
                {stats?.totalRecruiters != null
                  ? stats.totalRecruiters.toLocaleString('vi-VN')
                  : '—'}
              </strong>
            </span>
          </dd>
        </div>

        {[
          {
            label: 'Doanh nghiệp',
            value: stats?.totalCompanies,
            icon: Building2,
            hint:
              pendingCompaniesCount != null && pendingCompaniesCount > 0
                ? `${pendingCompaniesCount.toLocaleString('vi-VN')} chờ xác minh`
                : 'Đối tác tuyển dụng',
          },
          {
            label: 'Tin tuyển dụng',
            value: stats?.totalJobs,
            icon: BriefcaseBusiness,
            hint:
              pendingJobsCount != null && pendingJobsCount > 0
                ? `${pendingJobsCount.toLocaleString('vi-VN')} chờ kiểm duyệt`
                : 'Tin trên hệ thống',
          },
          {
            label: 'Hồ sơ ứng tuyển',
            value: stats?.totalApplications,
            icon: FolderKanban,
            hint: 'Tổng lượt nộp hồ sơ',
          },
          {
            label: 'Phiên trợ lý AI',
            value: stats?.totalChatSessions,
            icon: Bot,
            hint: 'Hội thoại đã lưu',
          },
        ].map(({ label, value, icon: Icon, hint }) => (
          <div className="admin-ui-kpi" key={label}>
            <div className="admin-ui-kpi-head">
              <dt className="admin-ui-kpi-label">{label}</dt>
              <span className="admin-ui-kpi-icon" aria-hidden="true">
                <Icon size={16} />
              </span>
            </div>
            <dd className="admin-ui-kpi-val">
              <AnimatedCount value={value} loading={loading} />
            </dd>
            <dd className="admin-ui-kpi-foot">{hint}</dd>
          </div>
        ))}
      </dl>

      {!loading && !stats && (
        <p className="admin-feedback" role="alert">
          Không thể tải số liệu tổng quan.
        </p>
      )}

      {/* ══════════════ INTERACTIVE ANALYTICS & MODERATION QUEUE ══════════════ */}
      <div className="admin-ui-analytics-grid admin-ui-enter admin-ui-enter-2">
        {/* Interactive Account Distribution Chart */}
        <section className="admin-ui-panel" aria-label="Phân bổ tài khoản">
          <div className="admin-ui-panel-head">
            <div>
              <h2 className="admin-ui-panel-title">
                <Activity size={16} className="text-jade-700" aria-hidden="true" />
                Phân bổ người dùng
              </h2>
              <p className="admin-ui-panel-sub">Tỷ trọng các nhóm tài khoản theo dữ liệu thực tế</p>
            </div>
            <Link to="/admin/users" viewTransition className="admin-ui-panel-link">
              Chi tiết <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>

          <div className="admin-ui-panel-body space-y-4">
            {loading ? (
              <div className="space-y-3">
                <div className="admin-ui-skel h-3 w-full" />
                <div className="admin-ui-skel h-10 w-full" />
                <div className="admin-ui-skel h-10 w-full" />
              </div>
            ) : !stats ? (
              <p className="admin-state">Chưa có dữ liệu phân bổ.</p>
            ) : (
              <>
                <div className="admin-ui-seg-track" role="img" aria-label="Biểu đồ tỷ trọng người dùng">
                  {userSegments.map((seg) => (
                    <div
                      key={seg.id}
                      className="admin-ui-seg-bar admin-ui-bar-anim"
                      style={{
                        width: `${Math.max(seg.pct, seg.count > 0 ? 3 : 0)}%`,
                        background: seg.color,
                        opacity: activeSegment && activeSegment !== seg.id ? 0.35 : 1,
                      }}
                    />
                  ))}
                </div>

                <div className="space-y-1.5">
                  {userSegments.map((seg) => (
                    <button
                      key={seg.id}
                      type="button"
                      onMouseEnter={() => setActiveSegment(seg.id)}
                      onMouseLeave={() => setActiveSegment(null)}
                      onFocus={() => setActiveSegment(seg.id)}
                      onBlur={() => setActiveSegment(null)}
                      onClick={() =>
                        setActiveSegment((prev) => (prev === seg.id ? null : seg.id))
                      }
                      className={`admin-ui-seg-row w-full text-left ${
                        activeSegment === seg.id ? 'is-active' : ''
                      }`}
                    >
                      <span className="flex items-center gap-2.5 text-sm font-medium text-ink">
                        <span
                          className="admin-ui-dot"
                          style={{ background: seg.color }}
                          aria-hidden="true"
                        />
                        {seg.label}
                      </span>
                      <span className="flex items-center gap-3 text-sm tabular-nums">
                        <strong className="font-semibold text-ink">
                          {seg.count.toLocaleString('vi-VN')}
                        </strong>
                        <span className="w-10 text-right text-xs font-semibold text-muted">
                          {seg.pct}%
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>

        {/* Moderation & Risk Telemetry Queue */}
        <section className="admin-ui-panel" aria-label="Hàng đợi kiểm duyệt">
          <div className="admin-ui-panel-head">
            <div>
              <h2 className="admin-ui-panel-title">
                <ShieldAlert size={16} className="text-jade-700" aria-hidden="true" />
                Hàng đợi kiểm duyệt
              </h2>
              <p className="admin-ui-panel-sub">Tin tuyển dụng &amp; doanh nghiệp cần xử lý</p>
            </div>
            <Link to="/admin/jobs" viewTransition className="admin-ui-panel-link">
              Mở hàng đợi <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>

          <div className="admin-ui-panel-body">
            <div className="admin-ui-queue-pills">
              <Link to="/admin/jobs" viewTransition className="admin-ui-queue-tile">
                <div>
                  <div className="text-xs font-semibold text-muted">Tin chờ duyệt</div>
                  <div className="mt-0.5 text-xs text-jade-700">Kiểm duyệt &amp; AI scan</div>
                </div>
                <span className="admin-ui-queue-count">
                  {pendingJobsCount != null ? pendingJobsCount.toLocaleString('vi-VN') : '—'}
                </span>
              </Link>

              <Link to="/admin/companies" viewTransition className="admin-ui-queue-tile">
                <div>
                  <div className="text-xs font-semibold text-muted">Công ty chờ duyệt</div>
                  <div className="mt-0.5 text-xs text-jade-700">Xác minh đối tác</div>
                </div>
                <span className="admin-ui-queue-count">
                  {pendingCompaniesCount != null
                    ? pendingCompaniesCount.toLocaleString('vi-VN')
                    : '—'}
                </span>
              </Link>
            </div>

            {loading ? (
              <div className="space-y-2">
                <div className="admin-ui-skel h-11 w-full" />
                <div className="admin-ui-skel h-11 w-full" />
              </div>
            ) : pendingJobs.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#d7e0d2] bg-[#fafaf6] p-4 text-center text-sm text-muted">
                Không có tin tuyển dụng nào đang chờ kiểm duyệt.
              </p>
            ) : (
              <ul className="divide-y divide-[#eef2eb]">
                {pendingJobs.slice(0, 3).map((job) => (
                  <li
                    key={job.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{job.title}</p>
                      <p className="truncate text-xs text-muted">
                        {job.company?.name || 'Doanh nghiệp'}
                      </p>
                    </div>
                    {job.riskLevel === 'MALICIOUS' ? (
                      <StatusBadge tone="danger" label="Độc hại" />
                    ) : job.riskLevel === 'SUSPICIOUS' ? (
                      <StatusBadge
                        tone="warning"
                        label={
                          job.trustScore != null ? `Nghi vấn (${job.trustScore}%)` : 'Nghi vấn'
                        }
                      />
                    ) : job.riskLevel === 'SAFE' ? (
                      <StatusBadge
                        tone="positive"
                        label={
                          job.trustScore != null ? `An toàn (${job.trustScore}%)` : 'An toàn'
                        }
                      />
                    ) : <StatusBadge tone="neutral" label="Chưa đánh giá" />}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* ══════════════ RECENT ACTIVITY FEEDS ══════════════ */}
      <div className="admin-activity admin-ui-enter admin-ui-enter-3">
        <ActivityPanel
          title="Người dùng mới"
          to="/admin/users"
          linkText="Quản lý người dùng"
          loading={loading}
          empty={users.length === 0}
          emptyText="Chưa có người dùng mới"
        >
          {users.map((user) => (
            <li key={user.id} className="admin-activity-row">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#e4ede0] text-xs font-bold text-[#2f5235]"
                  aria-hidden="true"
                >
                  {(user.fullName || user.email || 'U').charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                  <p className="truncate font-semibold text-ink">
                    {user.fullName || 'Chưa đặt tên'}
                  </p>
                  <p className="truncate text-xs text-muted">{user.email}</p>
                </div>
              </div>
              <StatusBadge label={roleLabel(user.role || 'ROLE_CANDIDATE')} />
            </li>
          ))}
        </ActivityPanel>

        <ActivityPanel
          title="Tin tuyển dụng mới"
          to="/admin/jobs"
          linkText="Kiểm duyệt tin"
          loading={loading}
          empty={jobs.length === 0}
          emptyText="Chưa có tin tuyển dụng mới"
        >
          {jobs.map((job) => (
            <li key={job.id} className="admin-activity-row">
              <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                <p className="truncate font-semibold text-ink">{job.title}</p>
                <p className="truncate text-xs text-muted">
                  {job.company?.name || 'Chưa gắn công ty'}
                </p>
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
    <section className="admin-ui-panel admin-activity-panel">
      <div className="admin-ui-panel-head">
        <h2 className="admin-ui-panel-title">{title}</h2>
        <Link to={to} viewTransition className="admin-ui-panel-link">
          {linkText} <ArrowUpRight size={14} aria-hidden="true" />
        </Link>
      </div>
      {loading ? (
        <div className="space-y-2 p-4" role="status">
          <div className="admin-ui-skel h-10 w-full" />
          <div className="admin-ui-skel h-10 w-full" />
          <div className="admin-ui-skel h-10 w-full" />
        </div>
      ) : empty ? (
        <p className="admin-state">{emptyText}</p>
      ) : (
        <ul>{children}</ul>
      )}
    </section>
  )
}
