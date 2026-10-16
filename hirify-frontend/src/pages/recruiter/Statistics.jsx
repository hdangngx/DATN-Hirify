import {
  BriefcaseBusiness,
  FileCheck2,
  UserCheck,
  UsersRound,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import PageHeader from '../../components/PageHeader'
import StatCard from '../../components/StatCard'
import applicationApi from '../../services/applicationApi'
import companyService from '../../services/companyService'
import jobService from '../../services/jobService'

const statusLabels = {
  PENDING: 'Chờ xử lý',
  REVIEWING: 'Đang xem xét',
  INTERVIEW: 'Phỏng vấn',
  ACCEPTED: 'Đã nhận',
  REJECTED: 'Từ chối',
}

export default function RecruiterStatistics() {
  const [jobs, setJobs] = useState([])
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    loadStatistics()
  }, [])

  async function loadStatistics() {
    try {
      setLoading(true)
      setError('')

      const companyId = companyService.getCurrentCompanyId()

      if (!companyId) {
        setError('Bạn chưa chọn công ty.')
        return
      }

      const [jobsData, applicationsData] = await Promise.all([
        jobService.getCompanyJobs(companyId, 0, 200),
        applicationApi.getCompanyApplications(companyId, 0, 500),
      ])

      setJobs(jobsData?.content || [])
      setApplications(applicationsData?.content || [])
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          'Không thể tải dữ liệu thống kê.',
      )
    } finally {
      setLoading(false)
    }
  }

  const openJobs = jobs.filter(
    (job) => job.status === 'PUBLISHED',
  ).length

  const totalApplications = applications.length

  const interviewCount = applications.filter(
    (app) =>
      app.status === 'INTERVIEW' ||
      app.status === 'ACCEPTED',
  ).length

  const interviewRate = percentage(
    interviewCount,
    totalApplications,
  )

  const acceptedCount = applications.filter(
    (app) => app.status === 'ACCEPTED',
  ).length

  const weeklyData = useMemo(
    () => buildWeeklyData(applications, 12),
    [applications],
  )

  const statusData = useMemo(
    () =>
      Object.keys(statusLabels).map((status) => ({
        status,
        label: statusLabels[status],
        count: applications.filter(
          (app) => app.status === status,
        ).length,
      })),
    [applications],
  )

  const maxWeekly = Math.max(
    ...weeklyData.map((item) => item.count),
    1,
  )

  return (
    <div>
      <PageHeader
        eyebrow="Phân tích"
        title="Thống kê tuyển dụng"
        description="Theo dõi hồ sơ và hiệu quả tuyển dụng dựa trên dữ liệu thực tế của công ty."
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
          value={loading ? '...' : openJobs}
          hint="Tin đang được xuất bản"
        />

        <StatCard
          icon={UsersRound}
          label="Tổng hồ sơ"
          value={loading ? '...' : totalApplications}
          hint="Tất cả hồ sơ đã nhận"
        />

        <StatCard
          icon={FileCheck2}
          label="Tỷ lệ phỏng vấn"
          value={loading ? '...' : `${interviewRate}%`}
          hint="Trên tổng hồ sơ"
        />

        <StatCard
          icon={UserCheck}
          label="Đã nhận"
          value={loading ? '...' : acceptedCount}
          hint="Ứng viên được tuyển"
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.55fr_.65fr]">
        <section className="card p-6">
          <div>
            <h2 className="text-lg font-semibold">
              Xu hướng ứng tuyển
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Số hồ sơ nhận được trong 12 tuần gần nhất
            </p>
          </div>

          <div className="mt-8 flex h-72 items-end gap-3 border-b border-slate-100 px-2">
            {weeklyData.map((item) => {
              const height =
                item.count === 0
                  ? 4
                  : Math.max(
                      12,
                      Math.round(
                        (item.count / maxWeekly) * 220,
                      ),
                    )

              return (
                <div
                  key={item.key}
                  className="group flex min-w-0 flex-1 flex-col items-center justify-end"
                >
                  <span className="mb-2 text-xs font-semibold text-slate-500 opacity-0 transition group-hover:opacity-100">
                    {item.count}
                  </span>

                  <div
                    className="w-full rounded-t-md bg-jade-500/80 transition group-hover:bg-jade-400"
                    style={{ height: `${height}px` }}
                  />

                  <span className="mt-2 text-xs text-slate-400">
                    {item.label}
                  </span>
                </div>
              )
            })}
          </div>
        </section>

        <section className="card p-6">
          <h2 className="text-lg font-semibold">
            Trạng thái hồ sơ
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Phân bổ hồ sơ hiện tại
          </p>

          <div className="mt-6 space-y-5">
            {statusData.map((item) => {
              const rate = percentage(
                item.count,
                totalApplications,
              )

              return (
                <div key={item.status}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500">
                      {item.label}
                    </span>
                    <strong>{item.count}</strong>
                  </div>

                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-jade-500"
                      style={{ width: `${rate}%` }}
                    />
                  </div>
                </div>
              )
            })}

            {!loading && totalApplications === 0 && (
              <p className="text-sm text-slate-400">
                Chưa có hồ sơ để thống kê.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

function percentage(value, total) {
  if (!total) return 0

  return Math.round((value / total) * 100)
}

function buildWeeklyData(applications, weeks) {
  const now = new Date()
  const currentMonday = startOfWeek(now)
  const result = []

  for (let i = weeks - 1; i >= 0; i -= 1) {
    const start = new Date(currentMonday)
    start.setDate(start.getDate() - i * 7)

    const end = new Date(start)
    end.setDate(end.getDate() + 7)

    const count = applications.filter((app) => {
      if (!app.appliedAt) {
        return false
      }

      const date = new Date(app.appliedAt)

      return date >= start && date < end
    }).length

    result.push({
      key: start.toISOString(),
      label: `${start.getDate()}/${start.getMonth() + 1}`,
      count,
    })
  }

  return result
}

function startOfWeek(date) {
  const result = new Date(date)

  result.setHours(0, 0, 0, 0)

  const day = result.getDay()
  const diff = day === 0 ? -6 : 1 - day

  result.setDate(result.getDate() + diff)

  return result
}
