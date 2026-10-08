import { Bot, BriefcaseBusiness, FileText, FolderKanban, Sparkles } from 'lucide-react'
import { Link } from 'react-router'
import PageHeader from '../../components/PageHeader'
import StatCard from '../../components/StatCard'
import StatusBadge from '../../components/StatusBadge'
import JobCard from '../../components/JobCard'
import { applications, recommendationJobs } from '../../data/mockData'

export default function CandidateDashboard() {
  return (
    <div>
      <PageHeader
        eyebrow="Ứng viên"
        title="Chào Nguyễn Văn A"
        description="Theo dõi hồ sơ, ứng tuyển và các cơ hội phù hợp với định hướng của bạn."
        action={<Link viewTransition to="/jobs" className="btn-primary">Tìm việc ngay</Link>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={FileText} label="Độ hoàn thiện hồ sơ" value="92%" hint="Còn 1 mục có thể bổ sung" />
        <StatCard icon={FolderKanban} label="Đã ứng tuyển" value="8" hint="+3 trong 30 ngày" />
        <StatCard icon={BriefcaseBusiness} label="Việc đã lưu" value="12" hint="4 việc sắp hết hạn" />
        <StatCard icon={Sparkles} label="Gợi ý phù hợp" value="24" hint="Cập nhật hôm nay" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.35fr_.65fr]">
        <section className="card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <div><h2 className="text-lg font-semibold text-ink">Ứng tuyển gần đây</h2><p className="mt-1 text-sm text-muted">Trạng thái mới nhất của các hồ sơ đã nộp.</p></div>
            <Link viewTransition to="/candidate/applications" className="text-base font-semibold text-jade-700">Xem tất cả</Link>
          </div>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-base">
              <thead><tr className="border-b border-[#e7eae4] text-sm text-muted"><th className="pb-3 font-medium">Vị trí</th><th className="pb-3 font-medium">Ngày nộp</th><th className="pb-3 font-medium">Trạng thái</th></tr></thead>
              <tbody>{applications.map((app) => <tr key={app.id} className="border-b border-[#f0f2ee] last:border-0"><td className="py-4"><p className="font-medium text-ink">{app.title}</p><p className="mt-1 text-sm text-muted">{app.company}</p></td><td className="py-4 text-muted">{app.appliedAt}</td><td className="py-4"><StatusBadge status={app.status} /></td></tr>)}</tbody>
            </table>
          </div>
        </section>

        <aside className="soft-surface p-5 sm:p-6">
          <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-lg bg-jade-200 text-jade-800"><Bot size={19} /></span><div><p className="text-sm font-medium text-jade-700">Trợ lý nghề nghiệp</p><h2 className="text-lg font-semibold text-ink">Gợi ý cho hồ sơ của bạn</h2></div></div>
          <p className="mt-4 text-base leading-6 text-muted">Hồ sơ đang phù hợp tốt với nhóm Frontend. Bổ sung một dự án React có kết quả đo lường sẽ giúp phần kinh nghiệm rõ ràng hơn.</p>
          <div className="mt-5 rounded-lg bg-white p-4">
            <div className="flex items-center justify-between text-sm"><span className="text-muted">Mức hoàn thiện hồ sơ</span><strong className="text-ink">92/100</strong></div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#e9ede6]"><div className="h-full w-[92%] rounded-full bg-jade-600" /></div>
          </div>
          <Link viewTransition to="/candidate/ai" className="mt-5 inline-flex text-base font-semibold text-jade-700">Xem phân tích chi tiết →</Link>
        </aside>
      </div>

      <section className="mt-7">
        <div className="mb-4 flex items-end justify-between gap-4"><div><h2 className="text-lg font-semibold text-ink">Gợi ý nổi bật cho bạn</h2><p className="mt-1 text-sm text-muted">Dựa trên hồ sơ và lịch sử tìm kiếm gần đây.</p></div><Link viewTransition to="/candidate/recommendations" className="text-base font-semibold text-jade-700">Xem thêm →</Link></div>
        <div className="grid gap-4 xl:grid-cols-2">{recommendationJobs.slice(0, 2).map((job) => <JobCard key={job.id} job={job} showMatch />)}</div>
      </section>
    </div>
  )
}
