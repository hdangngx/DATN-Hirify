import { Inbox } from 'lucide-react'

export default function EmptyState({
  title = 'Chưa có dữ liệu',
  description = 'Dữ liệu sẽ hiển thị tại đây khi có.',
  action = null,
}) {
  return (
    <div className="p26b-empty" role="status">
      <div className="p26b-empty-icon" aria-hidden="true">
        <Inbox size={22} strokeWidth={1.75} />
      </div>
      <h3 className="p26b-empty-title">{title}</h3>
      <p className="p26b-empty-desc">{description}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  )
}
