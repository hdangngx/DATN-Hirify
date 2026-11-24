import { X } from 'lucide-react'
import { useId, useLayoutEffect, useRef } from 'react'
import { closeAnimatedDialog } from '../utils/publicMotion'

export default function Modal({ open, animated = false, ...props }) {
  return animated ? <OpenModal {...props} open={open} animated /> : open ? <OpenModal {...props} /> : null
}

function OpenModal({ onClose, title, children, footer, open = true, animated = false }) {
  const dialog = useRef(null)
  const titleId = useId()

  useLayoutEffect(() => {
    const element = dialog.current
    if (open) {
      element.removeAttribute('data-closing')
      if (!element.open) element.showModal()
    } else if (element.open) {
      closeAnimatedDialog(element)
    }
  }, [open])

  useLayoutEffect(() => {
    const element = dialog.current
    return () => element.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      className={`market-dialog ${animated ? 'hx-animated-dialog' : ''}`}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div>
        <div className="market-dialog-head">
          <h2 id={titleId}>{title}</h2>
          <button type="button" onClick={onClose} aria-label="Đóng" className="market-button market-button-secondary">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="market-dialog-body">{children}</div>
        {footer && <div className="market-dialog-footer">{footer}</div>}
      </div>
    </dialog>
  )
}
