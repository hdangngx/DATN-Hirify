import { statusMap } from '../utils/status'

export default function StatusBadge({ status }) {
  const item = statusMap[status] || { label: status, className: 'bg-slate-50 text-slate-600 border-slate-200' }
  return <span className={`workspace-status inline-flex rounded-full border px-2.5 py-1 text-sm font-semibold ${item.className}`} data-status={status}>{item.label}</span>
}
