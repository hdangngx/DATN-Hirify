import { Bookmark, BriefcaseBusiness, Clock3, MapPin, WalletCards } from 'lucide-react'
import { Link } from 'react-router'

export default function JobCard({ job, showMatch = false }) {
  return (
    <article className="card card-hover h-full p-6 sm:p-7">
      <div className="flex gap-5 sm:gap-6">
        <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl border border-[#dde2d9] bg-jade-50 text-lg font-semibold text-jade-800">
          {job.logo}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <Link viewTransition to={`/jobs/${job.id}`} className="text-xl font-semibold leading-8 tracking-[-0.015em] text-ink hover:text-jade-700">
                {job.title}
              </Link>
              <p className="mt-1 text-base font-semibold text-[#5c6559]">{job.company}</p>
            </div>
            {showMatch && job.matchScore && (
              <span className="w-fit rounded-lg bg-jade-100 px-3 py-2 text-sm font-semibold text-jade-800">Phù hợp {job.matchScore}%</span>
            )}
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MetaItem icon={MapPin} label="Địa điểm" value={job.location} />
            <MetaItem icon={WalletCards} label="Mức lương" value={job.salary} strong />
            <MetaItem icon={BriefcaseBusiness} label="Hình thức" value={job.type} />
            <MetaItem icon={Clock3} label="Đăng tuyển" value={job.posted} />
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5">
            {job.tags.slice(0, 3).map((tag) => (
              <span key={tag} className="rounded-lg bg-[#f3f5f1] px-3.5 py-2 text-sm font-medium text-[#5f685c]">{tag}</span>
            ))}
          </div>

          {showMatch && job.reasons && (
            <p className="mt-5 rounded-xl bg-jade-50 px-4 py-3.5 text-base leading-7 text-[#5c6657]">{job.reasons.join(' · ')}</p>
          )}

          <div className="mt-6 flex items-center justify-between border-t border-[#edf0eb] pt-5">
            <button className="inline-flex items-center gap-2.5 text-base font-medium text-muted hover:text-ink" aria-label="Lưu việc làm">
              <Bookmark size={18} /> Lưu việc
            </button>
            <Link viewTransition to={`/jobs/${job.id}`} className="text-base font-semibold text-jade-700 hover:text-jade-800">Xem chi tiết →</Link>
          </div>
        </div>
      </div>
    </article>
  )
}

function MetaItem({ icon: Icon, label, value, strong = false }) {
  return (
    <div className="rounded-xl border border-[#e7eae4] bg-[#fafbf9] px-3.5 py-3">
      <div className="flex items-center gap-2 text-sm font-medium text-[#7a8377]">
        <Icon size={16} strokeWidth={1.8} /> {label}
      </div>
      <p className={`mt-1.5 text-base leading-6 ${strong ? 'font-semibold text-ink' : 'font-medium text-[#4e574c]'}`}>{value}</p>
    </div>
  )
}
