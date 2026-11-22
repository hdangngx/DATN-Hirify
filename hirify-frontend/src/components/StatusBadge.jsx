import { statusMap } from '../utils/status'

export default function StatusBadge({ status, label, tone }) {
  const item = statusMap[status]
  return (
    <span className="status-badge" data-tone={tone ?? item?.tone ?? 'neutral'}>
      {label ?? item?.label ?? status ?? '—'}
    </span>
  )
}
