export default function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="workspace-stat card min-w-0 p-4 sm:p-6">
      <div className="flex items-start justify-between gap-3 sm:gap-5">
        <div className="min-w-0 [overflow-wrap:anywhere]">
          <p className="text-base font-semibold text-muted">{label}</p>
          <p className="workspace-value mt-2 text-3xl font-semibold tracking-[-0.03em] text-ink">{value}</p>
          {hint && <p className="workspace-stat-hint mt-2 text-base leading-7 text-[#737c70]">{hint}</p>}
        </div>
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-jade-100 text-jade-700">
          <Icon size={21} strokeWidth={1.8} />
        </span>
      </div>
    </div>
  )
}
