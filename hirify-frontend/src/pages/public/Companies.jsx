import { ArrowRight, MapPin, Search, ShieldCheck, UsersRound } from 'lucide-react'
import { Link } from 'react-router'
import { companies } from '../../data/mockData'

export default function Companies() {
  return (
    <div className="min-h-screen bg-canvas pb-20">
      <section className="border-b border-[#dce2d8] bg-[#eef1eb]">
        <div className="container-page py-14 sm:py-16">
          <div className="max-w-4xl">
            <p className="text-base font-semibold text-jade-700">Doanh nghiệp</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.035em] text-ink sm:text-4xl">Tìm hiểu nơi bạn muốn làm việc</h1>
            <p className="mt-4 max-w-3xl text-lg leading-8 text-muted">Khám phá thông tin doanh nghiệp, quy mô, lĩnh vực hoạt động và các vị trí đang tuyển trước khi gửi hồ sơ.</p>
          </div>

          <label className="mt-8 flex min-h-16 max-w-4xl items-center gap-3 rounded-xl border border-[#dce2d8] bg-white px-5 shadow-sm">
            <Search size={21} className="shrink-0 text-jade-700" />
            <input className="w-full bg-transparent text-base outline-none placeholder:text-[#939b91]" placeholder="Tìm theo tên công ty hoặc ngành nghề" />
          </label>
        </div>
      </section>

      <div className="container-page py-10 sm:py-12">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold text-ink">Doanh nghiệp nổi bật</h2>
            <p className="mt-1 text-base text-muted">Các doanh nghiệp đang có nhu cầu tuyển dụng trên Hirify.</p>
          </div>
          <span className="hidden text-base font-medium text-muted sm:block">{companies.length} doanh nghiệp</span>
        </div>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {companies.map((company) => (
            <Link viewTransition to={`/companies/${company.id}`} key={company.id} className="card card-hover p-6">
              <div className="flex items-start gap-4">
                <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-jade-100 text-xl font-semibold text-jade-800">{company.logo}</div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate text-xl font-semibold text-ink">{company.name}</h3>
                    {company.verified && <ShieldCheck size={18} className="shrink-0 text-jade-700" />}
                  </div>
                  <p className="mt-1 text-base text-muted">{company.industry}</p>
                </div>
              </div>

              <div className="mt-6 space-y-3 border-t border-[#edf0eb] pt-5 text-base text-[#5f685c]">
                <div className="flex items-center gap-2.5"><MapPin size={18} className="text-jade-700" /> {company.location}</div>
                <div className="flex items-center gap-2.5"><UsersRound size={18} className="text-jade-700" /> {company.employees} nhân sự</div>
              </div>

              <div className="mt-6 flex items-center justify-between rounded-xl bg-jade-50 px-4 py-3">
                <span className="text-base font-semibold text-jade-800">{company.jobs} vị trí đang mở</span>
                <ArrowRight size={18} className="text-jade-700" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
