import { AlertTriangle } from 'lucide-react'
import { useId } from 'react'
import DashboardDialog from '../../components/DashboardDialog'

export default function DeleteDialog({ title, children, onClose, onConfirm, busy = false, error }) {
  const titleId = useId()
  const descriptionId = useId()

  return (
    <DashboardDialog labelledBy={titleId} describedBy={descriptionId} onClose={onClose}>
      <div className="w-md max-w-full overflow-hidden">
        <div className="flex items-start gap-3.5 border-b border-[#e5ebe1] bg-[#fafaf6] p-5 sm:p-6">
          <span
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#fbeceb] text-[#9c312a]"
            aria-hidden="true"
          >
            <AlertTriangle size={19} />
          </span>
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-bold tracking-[-0.02em] text-ink">
              {title}
            </h2>
            <p id={descriptionId} className="mt-1 text-sm leading-relaxed text-muted">
              {children}
            </p>
          </div>
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          {error && (
            <p className="admin-feedback" role="alert">
              {error}
            </p>
          )}
          <div className="admin-modal-footer">
            <button type="button" data-initial-focus className="btn-secondary" onClick={onClose}>
              Hủy
            </button>
            <button type="button" className="btn-danger" onClick={onConfirm} disabled={busy}>
              {busy ? 'Đang xóa…' : 'Xác nhận xóa'}
            </button>
          </div>
        </div>
      </div>
    </DashboardDialog>
  )
}
