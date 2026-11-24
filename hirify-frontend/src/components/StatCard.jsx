export default function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="workspace-stat p26b-stat min-w-0">
      <div className="p26b-stat-top">
        <p className="p26b-stat-label">{label}</p>
        <span className="p26b-stat-icon" aria-hidden="true">
          <Icon size={18} strokeWidth={1.85} />
        </span>
      </div>
      <p className="workspace-value p26b-stat-value">{value}</p>
      {hint && <p className="workspace-stat-hint p26b-stat-hint">{hint}</p>}
    </div>
  )
}
