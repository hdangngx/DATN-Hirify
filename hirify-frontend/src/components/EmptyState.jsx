import { Inbox } from 'lucide-react'

export default function EmptyState({
  title = 'Chưa có dữ liệu',
  description = 'Dữ liệu sẽ hiển thị tại đây khi có.',
  action = null,
}) {
  return (
    <div className="workspace-ui-empty" role="status">
      <div className="workspace-ui-empty-icon" aria-hidden="true">
        <Inbox size={22} strokeWidth={1.75} />
      </div>
      <h3 className="workspace-ui-empty-title">{title}</h3>
      <p className="workspace-ui-empty-desc">{description}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  )
}
