export default function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="card p-6">
      <div className="flex items-start justify-between gap-5">
        <div>
          <p className="text-base font-semibold text-muted">{label}</p>
          <p className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-ink">{value}</p>
          {hint && <p className="mt-2 text-base leading-7 text-[#737c70]">{hint}</p>}
        </div>
        <span className="grid h-12 w-12 place-items-center rounded-xl bg-jade-100 text-jade-700">
          <Icon size={21} strokeWidth={1.8} />
        </span>
      </div>
    </div>
  )
}
