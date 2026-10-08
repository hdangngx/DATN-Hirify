import { ArrowRight, Building2, MapPin, ShieldCheck, UsersRound } from 'lucide-react'
import { Link, useParams } from 'react-router'
import JobCard from '../../components/JobCard'
import { companies, jobs } from '../../data/mockData'

export default function CompanyDetail() {
  const { id } = useParams()
  const company = companies.find((x) => x.id === Number(id)) || companies[0]
  const companyJobs = jobs.filter((job) => job.companyId === company.id)

  return (
    <div className="min-h-screen bg-canvas pb-20">
      <section className="border-b border-[#d7ded1] bg-[#eef1eb]">
        <div className="container-page py-12 sm:py-14">
          <div className="flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-5">
              <div className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl border border-[#d4dbcf] bg-white text-3xl font-semibold text-jade-700 shadow-sm">{company.logo}</div>
              <div>
                <div className="flex items-center gap-2 text-base font-semibold text-jade-700">
                  <Building2 size={18} /> Hồ sơ doanh nghiệp
                  {company.verified && <ShieldCheck size={18} />}
                </div>
                <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-ink sm:text-4xl">{company.name}</h1>
                <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3 text-base text-muted">
                  <span>{company.industry}</span>
                  <span className="inline-flex items-center gap-2"><MapPin size={17} /> {company.location}</span>
                  <span className="inline-flex items-center gap-2"><UsersRound size={17} /> {company.employees} nhân sự</span>
                </div>
              </div>
            </div>
            <button className="btn-primary">Theo dõi công ty</button>
          </div>
        </div>
      </section>

      <div className="container-page grid gap-8 py-10 lg:grid-cols-[minmax(0,1fr)_340px] xl:gap-10">
        <main className="space-y-9">
          <section className="card p-6 sm:p-8">
            <h2 className="text-2xl font-semibold text-ink">Về công ty</h2>
            <p className="mt-4 max-w-4xl text-lg leading-8 text-[#5f665c]">{company.name} xây dựng môi trường làm việc hiện đại, chú trọng phát triển con người và tạo ra những sản phẩm có giá trị. Công ty đang mở rộng đội ngũ tại Việt Nam và tìm kiếm các ứng viên phù hợp để cùng phát triển dài hạn.</p>
          </section>

          <section>
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-semibold text-ink">Việc làm đang tuyển</h2>
                <p className="mt-1 text-base text-muted">{companyJobs.length} vị trí đang mở tại {company.name}.</p>
              </div>
              <Link viewTransition to="/jobs" className="text-base font-semibold text-jade-700">Xem tất cả <ArrowRight className="inline" size={17} /></Link>
            </div>
            <div className="grid gap-5">
              {companyJobs.length ? companyJobs.map((job) => <JobCard key={job.id} job={job} />) : <div className="card p-8 text-base text-muted">Hiện chưa có vị trí phù hợp.</div>}
            </div>
          </section>
        </main>

        <aside className="card h-fit p-6 lg:sticky lg:top-28">
          <h3 className="text-xl font-semibold text-ink">Thông tin doanh nghiệp</h3>
          <div className="mt-5 divide-y divide-[#e7eae4]">
            <Meta label="Quy mô" value={`${company.employees} nhân sự`} />
            <Meta label="Lĩnh vực" value={company.industry} />
            <Meta label="Trụ sở" value={company.location} />
            <Meta label="Đang tuyển" value={`${company.jobs} vị trí`} />
          </div>
          <Link viewTransition to="/jobs" className="btn-secondary mt-6 w-full">Xem mọi việc làm</Link>
        </aside>
      </div>
    </div>
  )
}

function Meta({ label, value }) {
  return <div className="py-4"><p className="text-sm font-medium text-muted">{label}</p><p className="mt-1 text-base font-semibold text-ink">{value}</p></div>
}
