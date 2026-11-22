import { X } from 'lucide-react'
import { useId, useLayoutEffect, useRef } from 'react'

export default function DashboardDialog({ id, labelledBy, describedBy, onClose, drawer = false, dismissOnBackdrop = drawer, returnFocus, children }) {
  const ref = useRef(null)

  useLayoutEffect(() => {
    const dialog = ref.current
    dialog.querySelector('[data-initial-focus]')?.setAttribute('autofocus', '')
    dialog.showModal()
    return () => {
      if (dialog.open) dialog.close()
      returnFocus?.current?.focus({ preventScroll: true })
    }
  }, [returnFocus])

  return (
    <dialog
      ref={ref}
      id={id}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      className={drawer ? 'dashboard-dialog dashboard-drawer' : 'dashboard-dialog'}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={dismissOnBackdrop ? (event) => {
        if (event.target === event.currentTarget) onClose()
      } : undefined}
    >
      {children}
    </dialog>
  )
}

export function DashboardFormDialog({ open, onClose, title, children, footer, returnFocus }) {
  const titleId = useId()
  if (!open) return null

  return (
    <DashboardDialog labelledBy={titleId} onClose={onClose} returnFocus={returnFocus} dismissOnBackdrop>
      <div className="w-lg border border-[#cfd4ca] bg-[#fffefa]">
        <div className="flex items-center justify-between gap-3 border-b border-[#d9ddd4] px-4 py-4 sm:px-6">
          <h3 id={titleId} className="display-font text-xl font-semibold text-ink">{title}</h3>
          <button type="button" aria-label="Đóng" onClick={onClose} className="grid h-9 w-9 shrink-0 place-items-center text-muted hover:bg-jade-100 hover:text-ink"><X size={18} /></button>
        </div>
        <div className="p-4 sm:p-6">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-3 border-t border-[#d9ddd4] px-4 py-4 sm:px-6">{footer}</div>}
      </div>
    </DashboardDialog>
  )
}
