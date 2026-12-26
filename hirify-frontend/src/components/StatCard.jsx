export default function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="workspace-stat workspace-ui-stat min-w-0">
      <div className="workspace-ui-stat-top">
        <p className="workspace-ui-stat-label">{label}</p>
        <span className="workspace-ui-stat-icon" aria-hidden="true">
          <Icon size={18} strokeWidth={1.85} />
        </span>
      </div>
      <p className="workspace-value workspace-ui-stat-value">{value}</p>
      {hint && <p className="workspace-stat-hint workspace-ui-stat-hint">{hint}</p>}
    </div>
  )
}
