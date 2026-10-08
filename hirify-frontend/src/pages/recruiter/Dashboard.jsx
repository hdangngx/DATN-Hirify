import { BriefcaseBusiness, Eye, FileCheck2, Plus, UsersRound } from 'lucide-react'
import { Link } from 'react-router'
import PageHeader from '../../components/PageHeader'
import StatCard from '../../components/StatCard'
import StatusBadge from '../../components/StatusBadge'
import { recruiterApplications } from '../../data/mockData'

export default function RecruiterDashboard() {
  return (
    <div>
      <PageHeader eyebrow="Nhà tuyển dụng" title="Tổng quan tuyển dụng" description="Theo dõi hiệu quả tin tuyển dụng và xử lý ứng viên tại một nơi." action={<Link viewTransition to="/recruiter/jobs/new" className="btn-primary"><Plus size={17} /> Đăng tin mới</Link>} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={BriefcaseBusiness} label="Tin đang mở" value="12" hint="3 tin sắp hết hạn" />
        <StatCard icon={UsersRound} label="Ứng viên mới" value="48" hint="+16 trong tuần này" />
        <StatCard icon={FileCheck2} label="Chờ đánh giá" value="21" hint="Cần xử lý" />
        <StatCard icon={Eye} label="Lượt xem tin" value="2.4K" hint="+18% so với tháng trước" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.25fr_.75fr]">
        <section className="card p-5 sm:p-6">
          <div className="flex items-center justify-between"><div><h2 className="text-lg font-semibold text-ink">Ứng viên mới nhất</h2><p className="mt-1 text-sm text-muted">Hồ sơ vừa ứng tuyển vào các vị trí đang mở.</p></div><Link viewTransition to="/recruiter/applications" className="text-base font-semibold text-jade-700">Xem tất cả</Link></div>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-base">
              <thead><tr className="border-b border-[#e7eae4] text-sm text-muted"><th className="pb-3 font-medium">Ứng viên</th><th className="pb-3 font-medium">Vị trí</th><th className="pb-3 font-medium">Mức phù hợp</th><th className="pb-3 font-medium">Trạng thái</th></tr></thead>
              <tbody>{recruiterApplications.map((app) => <tr key={app.id} className="border-b border-[#f0f2ee] last:border-0"><td className="py-4"><p className="font-medium text-ink">{app.name}</p><p className="mt-1 text-sm text-muted">{app.appliedAt}</p></td><td className="py-4 text-[#596257]">{app.job}</td><td className="py-4"><span className="font-semibold text-jade-700">{app.score}%</span></td><td className="py-4"><StatusBadge status={app.status} /></td></tr>)}</tbody>
            </table>
          </div>
        </section>

        <aside className="card p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-ink">Hiệu quả tuyển dụng</h2><p className="mt-1 text-sm text-muted">30 ngày gần nhất</p>
          <div className="mt-6 space-y-5"><Metric label="Lượt xem → Ứng tuyển" value="12.8%" width="72%" /><Metric label="Ứng tuyển → Phỏng vấn" value="31.5%" width="60%" /><Metric label="Phỏng vấn → Nhận việc" value="38.4%" width="68%" /></div>
          <div className="mt-6 rounded-lg bg-jade-50 p-4"><p className="text-sm font-semibold text-jade-800">Gợi ý vận hành</p><p className="mt-1 text-sm leading-5 text-[#63705f]">Tin Frontend Developer có tỷ lệ chuyển đổi tốt nhất. Nên ưu tiên xử lý 8 hồ sơ mới trong hôm nay.</p></div>
        </aside>
      </div>
    </div>
  )
}

function Metric({ label, value, width }) {
  return <div><div className="flex items-center justify-between text-sm"><span className="text-muted">{label}</span><strong className="font-semibold text-ink">{value}</strong></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-[#edf0eb]"><div className="h-full rounded-full bg-jade-600" style={{ width }} /></div></div>
}
