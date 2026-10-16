import {
  BriefcaseBusiness,
  FileCheck2,
  Plus,
  UserCheck,
  UsersRound,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import PageHeader from '../../components/PageHeader'
import StatCard from '../../components/StatCard'
import StatusBadge from '../../components/StatusBadge'
import applicationApi from '../../services/applicationApi'
import companyService from '../../services/companyService'
import jobService from '../../services/jobService'

export default function RecruiterDashboard() {
  const [jobs, setJobs] = useState([])
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    loadDashboard()
  }, [])

  async function loadDashboard() {
    try {
      setLoading(true)
      setError('')

      const companyId = companyService.getCurrentCompanyId()

      if (!companyId) {
        setError('Bạn chưa chọn công ty.')
        return
      }

      const [jobsData, applicationData] = await Promise.all([
        jobService.getCompanyJobs(companyId, 0, 200),
        applicationApi.getCompanyApplications(companyId, 0, 200),
      ])

      setJobs(jobsData?.content || [])
      setApplications(applicationData?.content || [])
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          'Không thể tải dữ liệu tổng quan.',
      )
    } finally {
      setLoading(false)
    }
  }

  const stats = useMemo(() => {
    const openJobs = jobs.filter(
      (job) => job.status === 'PUBLISHED',
    ).length

    const newApplications = applications.filter((app) =>
      withinDays(app.appliedAt, 7),
    ).length

    const waiting = applications.filter(
      (app) =>
        app.status === 'PENDING' ||
        app.status === 'REVIEWING',
    ).length

    const accepted = applications.filter(
      (app) => app.status === 'ACCEPTED',
    ).length

    return {
      openJobs,
      newApplications,
      waiting,
      accepted,
    }
  }, [jobs, applications])

  const latest = applications.slice(0, 5)

  const handled = percentage(
    applications.filter(
      (app) => app.status !== 'PENDING',
    ).length,
    applications.length,
  )

  const interviewCount = applications.filter(
    (app) =>
      app.status === 'INTERVIEW' ||
      app.status === 'ACCEPTED',
  ).length

  const interviewRate = percentage(
    interviewCount,
    applications.length,
  )

  const acceptedRate = percentage(
    applications.filter(
      (app) => app.status === 'ACCEPTED',
    ).length,
    interviewCount,
  )

  return (
    <div>
      <PageHeader
        eyebrow="Nhà tuyển dụng"
        title="Tổng quan tuyển dụng"
        description="Theo dõi tin tuyển dụng và hồ sơ ứng viên của doanh nghiệp."
        action={
          <Link
            viewTransition
            to="/recruiter/jobs/new"
            className="btn-primary"
          >
            <Plus size={17} />
            Đăng tin mới
          </Link>
        }
      />

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={BriefcaseBusiness}
          label="Tin đang mở"
          value={loading ? '...' : stats.openJobs}
          hint="Tin đang được xuất bản"
        />

        <StatCard
          icon={UsersRound}
          label="Ứng viên mới"
          value={loading ? '...' : stats.newApplications}
          hint="Trong 7 ngày gần nhất"
        />

        <StatCard
          icon={FileCheck2}
          label="Chờ đánh giá"
          value={loading ? '...' : stats.waiting}
          hint="Chờ xử lý hoặc xem xét"
        />

        <StatCard
          icon={UserCheck}
          label="Đã nhận"
          value={loading ? '...' : stats.accepted}
          hint="Ứng viên đã được tuyển"
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.25fr_.75fr]">
        <section className="card p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">
                Ứng viên mới nhất
              </h2>
              <p className="mt-1 text-sm text-muted">
                Hồ sơ ứng tuyển gần đây của công ty.
              </p>
            </div>

            <Link
              viewTransition
              to="/recruiter/applications"
              className="font-semibold text-jade-700"
            >
              Xem tất cả
            </Link>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[650px] text-left">
              <thead>
                <tr className="border-b border-slate-200 text-sm text-muted">
                  <th className="pb-3">Ứng viên</th>
                  <th className="pb-3">Vị trí</th>
                  <th className="pb-3">Ngày nộp</th>
                  <th className="pb-3">Trạng thái</th>
                </tr>
              </thead>

              <tbody>
                {latest.map((app) => (
                  <tr
                    key={app.id}
                    className="border-b border-slate-100"
                  >
                    <td className="py-4">
                      <p className="font-medium">
                        {app.candidateName || 'Ứng viên'}
                      </p>
                      <p className="mt-1 text-sm text-muted">
                        {app.candidateEmail}
                      </p>
                    </td>

                    <td className="py-4">
                      {app.jobTitle}
                    </td>

                    <td className="py-4 text-muted">
                      {formatDate(app.appliedAt)}
                    </td>

                    <td className="py-4">
                      <StatusBadge status={app.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {!loading && latest.length === 0 && (
              <p className="py-8 text-center text-muted">
                Chưa có hồ sơ ứng tuyển.
              </p>
            )}
          </div>
        </section>

        <aside className="card p-6">
          <h2 className="text-lg font-semibold">
            Hiệu quả tuyển dụng
          </h2>

          <p className="mt-1 text-sm text-muted">
            Tính trực tiếp từ hồ sơ hiện tại
          </p>

          <div className="mt-6 space-y-5">
            <Metric
              label="Hồ sơ đã xử lý"
              value={handled}
            />

            <Metric
              label="Ứng tuyển → Phỏng vấn"
              value={interviewRate}
            />

            <Metric
              label="Phỏng vấn → Nhận việc"
              value={acceptedRate}
            />
          </div>

          <div className="mt-6 rounded-lg bg-jade-50 p-4">
            <p className="text-sm font-semibold text-jade-800">
              Trạng thái hiện tại
            </p>

            <p className="mt-1 text-sm text-[#63705f]">
              {stats.waiting > 0
                ? `Có ${stats.waiting} hồ sơ đang chờ xử lý hoặc xem xét.`
                : 'Không có hồ sơ nào đang chờ xử lý.'}
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}

function Metric({ label, value }) {
  const safeValue = Math.min(Math.max(value, 0), 100)

  return (
    <div>
      <div className="flex justify-between text-sm">
        <span className="text-muted">{label}</span>
        <strong>{safeValue}%</strong>
      </div>

      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-jade-600"
          style={{ width: `${safeValue}%` }}
        />
      </div>
    </div>
  )
}

function percentage(value, total) {
  if (!total) return 0

  return Math.round((value / total) * 100)
}

function withinDays(value, days) {
  if (!value) return false

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return false
  }

  return (
    Date.now() - date.getTime() <=
    days * 86400000
  )
}

function formatDate(value) {
  if (!value) return '-'

  const date = new Date(value)

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('vi-VN')
}
