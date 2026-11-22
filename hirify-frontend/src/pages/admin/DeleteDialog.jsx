import { useId } from 'react'
import DashboardDialog from '../../components/DashboardDialog'

export default function DeleteDialog({ title, children, onClose, onConfirm, busy = false, error }) {
  const titleId = useId()
  const descriptionId = useId()

  return (
    <DashboardDialog labelledBy={titleId} describedBy={descriptionId} onClose={onClose}>
      <div className="w-md max-w-full space-y-4 p-4 sm:p-6">
        <h2 id={titleId} className="text-xl text-ink">{title}</h2>
        <p id={descriptionId} className="admin-modal-copy">{children}</p>
        {error && <p className="admin-feedback" role="alert">{error}</p>}
        <div className="admin-modal-footer">
          <button type="button" data-initial-focus className="btn-secondary" onClick={onClose}>Hủy</button>
          <button type="button" className="btn-danger" onClick={onConfirm} disabled={busy}>
            {busy ? 'Đang xóa…' : 'Xác nhận xóa'}
          </button>
        </div>
      </div>
    </DashboardDialog>
  )
}
