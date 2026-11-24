import { SlidersHorizontal, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { closeAnimatedDialog } from '../utils/publicMotion'

export default function PublicFilterPanel({ open, onOpenChange, count, total, loading, onReset, children }) {
  const [desktop, setDesktop] = useState(() => window.matchMedia('(min-width: 1024px)').matches)
  const dialog = useRef(null)
  const trigger = useRef(null)
  useEffect(() => {
    const query = window.matchMedia('(min-width: 1024px)')
    const update = () => { setDesktop(query.matches); if (query.matches) onOpenChange(false) }
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [onOpenChange])
  useLayoutEffect(() => {
    const element = dialog.current
    if (!element || desktop) return
    if (open) {
      element.removeAttribute('data-closing')
      if (!element.open) element.showModal()
    } else if (element.open) closeAnimatedDialog(element)
  }, [open, desktop])

  const content = <div className="hx-filter-panel" id="job-filters">
    <div className="hx-filter-head"><strong id="job-filter-title"><SlidersHorizontal size={18} aria-hidden="true" /> Bộ lọc{count > 0 && ` (${count})`}</strong>
      {!desktop && <button type="button" autoFocus className="hx-filter-close" aria-label="Đóng bộ lọc" onClick={() => onOpenChange(false)}><X size={20} /></button>}
    </div>
    <button type="button" className="hx-filter-reset" onClick={onReset}>Xóa bộ lọc</button>
    {children}
  </div>

  return <aside className="card market-filters h-fit lg:sticky lg:top-24">
    {desktop ? content : <>
      <button ref={trigger} type="button" className="market-button hx-filter-toggle" aria-expanded={open} aria-controls="job-filters" aria-haspopup="dialog" onClick={() => onOpenChange(true)}><span><SlidersHorizontal size={18} />Lọc việc làm{count > 0 && ` (${count})`}</span><span>Điều chỉnh</span></button>
      <dialog ref={dialog} className="hx-filter-drawer" aria-labelledby="job-filter-title" onCancel={event => { event.preventDefault(); onOpenChange(false) }} onClose={() => { onOpenChange(false); trigger.current?.focus({ preventScroll: true }) }} onClick={event => { if (event.target === event.currentTarget) onOpenChange(false) }}>
        {content}
        <div className="hx-filter-done"><button type="button" className="market-button market-button-primary" onClick={() => onOpenChange(false)}>{loading ? 'Đang tìm việc làm…' : `Xem ${total} việc làm`}</button></div>
      </dialog>
    </>}
  </aside>
}
