import { X } from 'lucide-react'

export default function Modal({ open, onClose, title, children, footer }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/45 p-4 backdrop-blur-sm" onMouseDown={onClose}>
      <div className="w-full max-w-lg border border-[#cfd4ca] bg-[#fffefa] shadow-2xl" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-[#d9ddd4] px-6 py-4">
          <h3 className="display-font text-xl font-semibold tracking-[-0.03em] text-ink">{title}</h3>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center text-muted hover:bg-jade-100 hover:text-ink"><X size={18} /></button>
        </div>
        <div className="p-6">{children}</div>
        {footer && <div className="flex justify-end gap-3 border-t border-[#d9ddd4] px-6 py-4">{footer}</div>}
      </div>
    </div>
  )
}
