import { ArrowRight, Bookmark, Briefcase, Building2, CalendarDays, Check, Clock3, MapPin, Share2, WalletCards } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import Modal from '../../components/Modal'
import JobCard from '../../components/JobCard'
import { jobs } from '../../data/mockData'
import { useAuth } from '../../context/AuthContext'

export default function JobDetail() {
  const { id } = useParams()
  const job = jobs.find((x) => x.id === Number(id)) || jobs[0]
  const { user } = useAuth()
  const [applyOpen, setApplyOpen] = useState(false)
  const [done, setDone] = useState(false)

  return (
    <div className="min-h-screen bg-canvas pb-20">
      <section className="border-b border-[#d8ded4] bg-[#eef1eb]">
        <div className="container-page py-10 sm:py-12">
          <div className="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-lg bg-jade-100 px-3 py-2 text-base font-semibold text-jade-800">
                <span className="h-2.5 w-2.5 rounded-full bg-jade-600" /> Đang tuyển {job.featured && <span>· Nổi bật</span>}
              </div>
              <div className="mt-5 flex items-start gap-5">
                <div className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl border border-[#d4dbcf] bg-white text-3xl font-semibold text-jade-700 shadow-sm">{job.logo}</div>
                <div>
                  <h1 className="max-w-4xl text-3xl font-semibold leading-tight tracking-[-0.035em] text-ink sm:text-4xl">{job.title}</h1>
                  <Link viewTransition to={`/companies/${job.companyId}`} className="mt-3 inline-flex items-center gap-2 text-lg font-medium text-muted hover:text-ink"><Building2 size={19} /> {job.company}</Link>
                </div>
              </div>
            </div>
            <div className="flex gap-3">
              <button className="btn-secondary"><Bookmark size={18} /> Lưu việc</button>
              <button className="btn-secondary" aria-label="Chia sẻ"><Share2 size={18} /> Chia sẻ</button>
            </div>
          </div>
        </div>
      </section>

      <div className="container-page grid gap-8 py-10 lg:grid-cols-[minmax(0,1fr)_360px] xl:gap-10">
        <main>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Info icon={WalletCards} label="Mức lương" value={job.salary} />
            <Info icon={MapPin} label="Địa điểm" value={job.location} />
            <Info icon={Briefcase} label="Hình thức" value={job.type} />
            <Info icon={CalendarDays} label="Hạn nộp" value={job.deadline} />
          </div>

          <div className="mt-8 space-y-5">
            <Section title="Mô tả công việc"><p>{job.description}</p></Section>
            <Section title="Yêu cầu ứng viên"><ul className="space-y-3.5">{job.requirements.map((x) => <li key={x} className="flex gap-3"><Check size={20} className="mt-1 shrink-0 text-jade-700" /><span>{x}</span></li>)}</ul></Section>
            <Section title="Quyền lợi"><ul className="space-y-3.5">{job.benefits.map((x) => <li key={x} className="flex gap-3"><Check size={20} className="mt-1 shrink-0 text-jade-700" /><span>{x}</span></li>)}</ul></Section>
            <Section title="Kỹ năng liên quan"><div className="flex flex-wrap gap-2.5">{job.tags.map((tag) => <span key={tag} className="rounded-lg bg-jade-50 px-3.5 py-2 text-base font-medium text-jade-800">{tag}</span>)}</div></Section>
          </div>
        </main>

        <aside>
          <div className="card sticky top-28 p-6">
            <p className="text-base font-semibold text-jade-700">Ứng tuyển vị trí này</p>
            <p className="mt-2 text-2xl font-semibold tracking-[-0.025em] text-ink">Sẵn sàng cho bước tiếp theo?</p>
            <p className="mt-3 text-base leading-7 text-muted">Gửi CV của bạn và theo dõi toàn bộ trạng thái hồ sơ ngay trong Hirify.</p>
            <button onClick={() => setApplyOpen(true)} className="btn-primary mt-6 w-full">Ứng tuyển ngay <ArrowRight size={18} /></button>
            <p className="mt-4 flex items-center gap-2 text-base text-muted"><Clock3 size={17} /> Đăng {job.posted}</p>
            <div className="my-6 border-t border-[#e4e8e1]" />
            <Meta label="Cấp bậc" value={job.level} />
            <Meta label="Ngành nghề" value={job.category} />
            <Meta label="Số lượng" value="3 người" />
          </div>
        </aside>
      </div>

      <section className="container-page pt-8">
        <div className="border-t border-[#d8ded4] pt-9">
          <div className="flex items-end justify-between gap-4">
            <div><h2 className="text-2xl font-semibold text-ink">Việc làm tương tự</h2><p className="mt-1 text-base text-muted">Một số cơ hội khác bạn có thể quan tâm.</p></div>
            <Link viewTransition to="/jobs" className="text-base font-semibold text-jade-700">Xem thêm →</Link>
          </div>
          <div className="mt-5 grid gap-5 lg:grid-cols-2">{jobs.filter((x) => x.id !== job.id).slice(0, 2).map((x) => <JobCard key={x.id} job={x} />)}</div>
        </div>
      </section>

      <Modal open={applyOpen} onClose={() => { setApplyOpen(false); setDone(false) }} title={done ? 'Ứng tuyển thành công' : `Ứng tuyển ${job.title}`} footer={!done && <><button className="btn-secondary" onClick={() => setApplyOpen(false)}>Hủy</button><button className="btn-primary" onClick={() => setDone(true)}>Xác nhận ứng tuyển</button></>}>
        {done ? <div className="py-5 text-center"><div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-jade-100 text-jade-800"><Check size={28} /></div><h3 className="mt-4 text-xl font-semibold">Hồ sơ đã được gửi.</h3><p className="mt-2 text-base leading-7 text-muted">Bạn có thể theo dõi trạng thái trong mục “Đã ứng tuyển”.</p></div> : user ? <div><label className="label">Chọn CV</label><select className="input"><option>CV_NguyenVanA.pdf</option><option>CV_Frontend_2026.pdf</option></select><label className="label mt-5">Lời nhắn cho nhà tuyển dụng</label><textarea className="input min-h-32 resize-none" placeholder="Giới thiệu ngắn gọn về bạn..." /></div> : <div className="rounded-xl bg-jade-50 p-5 text-base leading-7 text-jade-800">Bạn đang xem bản demo. Hãy <Link viewTransition to="/login" className="font-semibold underline">đăng nhập</Link> để quản lý CV và theo dõi hồ sơ ứng tuyển.</div>}
      </Modal>
    </div>
  )
}

function Info({ icon: Icon, label, value }) {
  return <div className="card p-5"><div className="flex items-center gap-2 text-base font-medium text-muted"><Icon size={19} className="text-jade-700" /> {label}</div><p className="mt-2 text-lg font-semibold text-ink">{value}</p></div>
}

function Section({ title, children }) {
  return <section className="card p-6 sm:p-8"><h2 className="text-2xl font-semibold text-ink">{title}</h2><div className="mt-5 text-lg leading-8 text-[#5f665c]">{children}</div></section>
}

function Meta({ label, value }) {
  return <div className="flex justify-between gap-4 border-b border-[#e4e8e1] py-3.5 text-base last:border-0"><span className="text-muted">{label}</span><strong className="text-right font-semibold text-ink">{value}</strong></div>
}
