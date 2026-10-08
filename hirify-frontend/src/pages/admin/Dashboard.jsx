import { BriefcaseBusiness, Building2, MessageSquareText, UsersRound } from 'lucide-react'
import PageHeader from '../../components/PageHeader'
import StatCard from '../../components/StatCard'
import { adminUsers, jobs } from '../../data/mockData'

export default function AdminDashboard() {
  return (
    <div>
      <PageHeader eyebrow="Quản trị hệ thống" title="Tổng quan hệ thống" description="Theo dõi người dùng, doanh nghiệp, tin tuyển dụng và hoạt động AI trên nền tảng." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={UsersRound} label="Người dùng" value="12,480" hint="+328 tháng này" />
        <StatCard icon={Building2} label="Doanh nghiệp" value="486" hint="18 chờ xác minh" />
        <StatCard icon={BriefcaseBusiness} label="Tin tuyển dụng" value="1,284" hint="932 đang mở" />
        <StatCard icon={MessageSquareText} label="Phiên chat AI" value="6,942" hint="+21% tháng này" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className="card p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-ink">Người dùng mới</h2><p className="mt-1 text-sm text-muted">Tài khoản được tạo gần đây.</p>
          <div className="mt-4 divide-y divide-[#edf0eb]">{adminUsers.map((user) => <div key={user.id} className="flex items-center gap-3 py-3.5"><div className="grid h-9 w-9 place-items-center rounded-lg bg-[#f1f3ef] text-sm font-semibold text-[#657063]">{user.name.slice(0,2).toUpperCase()}</div><div className="min-w-0 flex-1"><p className="truncate text-base font-medium text-ink">{user.name}</p><p className="truncate text-sm text-muted">{user.email}</p></div><span className="rounded-md bg-[#f3f5f1] px-2.5 py-1 text-xs font-medium text-[#667064]">{user.role}</span></div>)}</div>
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-ink">Tin tuyển dụng gần đây</h2><p className="mt-1 text-sm text-muted">Theo dõi nhanh nội dung mới trên nền tảng.</p>
          <div className="mt-4 divide-y divide-[#edf0eb]">{jobs.slice(0,4).map((job) => <div key={job.id} className="flex items-center gap-3 py-3.5"><div className="grid h-9 w-9 place-items-center rounded-lg bg-jade-50 text-sm font-semibold text-jade-700">{job.logo}</div><div className="min-w-0 flex-1"><p className="truncate text-base font-medium text-ink">{job.title}</p><p className="truncate text-sm text-muted">{job.company}</p></div><span className="text-xs text-muted">{job.posted}</span></div>)}</div>
        </section>
      </div>

      <div className="card mt-6 p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-ink">Tình trạng hệ thống</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-3"><Health label="Backend API" /><Health label="PostgreSQL" /><Health label="AI Service" /></div>
      </div>
    </div>
  )
}

function Health({ label }) {
  return <div className="rounded-lg border border-[#e4e9e0] bg-[#fbfcfa] p-4"><p className="text-sm text-muted">{label}</p><p className="mt-1 flex items-center gap-2 text-base font-semibold text-[#47714d]"><span className="h-2 w-2 rounded-full bg-[#5f9768]" /> Hoạt động</p></div>
}
