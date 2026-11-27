import { X } from 'lucide-react'
import { useId, useLayoutEffect, useRef } from 'react'

export default function DashboardDialog({
  id,
  labelledBy,
  describedBy,
  onClose,
  drawer = false,
  drawerSide = 'left',
  dismissOnBackdrop = drawer,
  returnFocus,
  children,
}) {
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

  const drawerClass = drawer
    ? drawerSide === 'right'
      ? 'dashboard-dialog dashboard-drawer dashboard-drawer--right'
      : 'dashboard-dialog dashboard-drawer'
    : 'dashboard-dialog'

  return (
    <dialog
      ref={ref}
      id={id}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      className={drawerClass}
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
      <div className="w-lg overflow-hidden rounded-2xl border border-[#dce4d8] bg-[#ffffff]">
        <div className="flex items-center justify-between gap-3 border-b border-[#e5ebe1] bg-[#fafaf6] px-5 py-4 sm:px-6">
          <h3 id={titleId} className="text-lg font-bold tracking-[-0.02em] text-ink">{title}</h3>
          <button
            type="button"
            aria-label="Đóng"
            onClick={onClose}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-[#e4ede0] hover:text-ink"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="p-5 sm:p-6">{children}</div>
        {footer && (
          <div className="flex flex-wrap justify-end gap-2.5 border-t border-[#e5ebe1] bg-[#fafaf6] px-5 py-3.5 sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </DashboardDialog>
  )
}
