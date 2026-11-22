import { AlertTriangle, Bell, Calendar, FileText, Info, Trash2 } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import notificationApi from '../services/notificationApi'

const icons = {
  APPLICATION: FileText,
  INTERVIEW: Calendar,
  JOB_STATUS: FileText,
  COMPANY_STATUS: Info,
  SYSTEM_ALERT: AlertTriangle,
  HR_REQUEST: Info,
}

const relativeTime = (value) => {
  if (!value) return ''
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000))
  if (seconds < 60) return 'Vừa xong'
  if (seconds < 3600) return `${Math.floor(seconds / 60)} phút trước`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} giờ trước`
  if (seconds < 172800) return 'Hôm qua'
  return new Date(value).toLocaleDateString('vi-VN')
}

export default function NotificationDropdown({ dashboard = false }) {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])
  const [unread, setUnread] = useState(0)
  const [error, setError] = useState('')
  const [deletingId, setDeletingId] = useState(null)
  const ref = useRef(null)
  const trigger = useRef(null)
  const panelId = useId()
  const navigate = useNavigate()

  const load = async () => {
    try {
      setError('')
      const [page, count] = await Promise.all([notificationApi.list(), notificationApi.unreadCount()])
      setItems(page?.content || [])
      setUnread(Number(count || 0))
    } catch (loadError) {
      console.error('Không thể tải thông báo:', loadError)
      setError('Không thể tải thông báo. Vui lòng thử lại.')
    }
  }

  useEffect(() => {
    load()
    const close = (event) => {
      if (ref.current && !ref.current.contains(event.target)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const openNotification = async (item) => {
    if (!item.isRead) {
      await notificationApi.markRead(item.id)
      setUnread((value) => Math.max(0, value - 1))
      setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, isRead: true } : entry))
    }
    setOpen(false)
    if (item.referenceUrl) navigate(item.referenceUrl)
  }

  const markAll = async () => {
    try {
      await notificationApi.markAllRead()
      setUnread(0)
      setItems((current) => current.map((item) => ({ ...item, isRead: true })))
    } catch (markError) {
      console.error('Không thể đánh dấu tất cả thông báo:', markError)
      setError('Không thể cập nhật thông báo. Vui lòng thử lại.')
    }
  }

  const deleteNotification = async (event, item) => {
    event.stopPropagation()
    // Keep focus inside the dropdown before disabling/removing the delete button.
    if (dashboard && event.currentTarget === document.activeElement) trigger.current?.focus()
    try {
      setDeletingId(item.id)
      await notificationApi.remove(item.id)
      setItems((current) => current.filter((entry) => entry.id !== item.id))
      if (!item.isRead) setUnread((value) => Math.max(0, value - 1))
      setError('')
    } catch (deleteError) {
      console.error('Không thể xóa thông báo:', deleteError)
      setError('Không thể xóa thông báo. Vui lòng thử lại.')
    } finally {
      setDeletingId(null)
    }
  }

  const handleNotificationKeyDown = (event, item) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      openNotification(item)
    }
  }

  return (
    <div
      ref={ref}
      className={dashboard ? 'sm:relative' : 'relative'}
      onBlur={dashboard && open ? (event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      } : undefined}
      onKeyDown={dashboard && open ? (event) => {
        if (event.key === 'Escape' && !event.defaultPrevented) {
          event.preventDefault()
          setOpen(false)
          trigger.current?.focus()
        }
      } : undefined}
    >
      <button ref={trigger} aria-expanded={dashboard ? open : undefined} aria-controls={dashboard && open ? panelId : undefined} type="button" onClick={() => setOpen((value) => !value)} aria-label="Thông báo" className="relative grid h-11 w-11 place-items-center rounded-lg text-muted hover:bg-jade-50 hover:text-ink">
        <Bell size={19} />
        {unread > 0 && <span className="absolute right-1 top-1 min-w-4 rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">{unread > 99 ? '99+' : unread}</span>}
      </button>
      {open && (
        <div id={dashboard ? panelId : undefined} className={`absolute top-full z-50 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl ${dashboard ? "right-4 w-[min(calc(100vw-2rem),380px)] sm:right-0" : "right-0 w-[min(92vw,380px)]"}`}>
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div><h3 className="font-semibold text-ink">Thông báo</h3><p className="text-xs text-muted">{unread} chưa đọc</p></div>
            <button type="button" onClick={markAll} className="text-xs font-medium text-jade-700 hover:underline">Đánh dấu tất cả đã đọc</button>
          </div>
          {error && <p className="border-b border-rose-100 bg-rose-50 px-4 py-2 text-xs text-rose-700">{error}</p>}
          <div className="max-h-[min(65vh,420px)] overflow-y-auto">
            {items.length === 0 ? <p className="px-5 py-10 text-center text-sm text-muted">Bạn chưa có thông báo nào.</p> : items.map((item) => {
              const Icon = icons[item.type] || Bell
              const content = <>
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-jade-700 shadow-sm border border-slate-100">
                  <Icon size={16} />
                </span>
                <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-ink">{item.title}</span><span className="mt-1 block text-xs leading-5 text-slate-600">{item.content}</span><span className="mt-1 block text-[11px] text-muted">{relativeTime(item.createdAt)}</span></span>
                {!item.isRead && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-emerald-500" />}
              </>
              return <div
                key={item.id}
                role={dashboard ? undefined : "button"}
                tabIndex={dashboard ? undefined : 0}
                onClick={dashboard ? undefined : () => openNotification(item)}
                onKeyDown={dashboard ? undefined : (event) => handleNotificationKeyDown(event, item)}
                className={`flex items-start w-full gap-3 border-b border-slate-100 px-4 py-3 text-left hover:bg-slate-50 ${item.isRead ? 'bg-white' : 'bg-emerald-50'}`}
              >
                {dashboard ? (
                  <button type="button" onClick={() => openNotification(item)} className="flex min-w-0 flex-1 items-start gap-3 rounded-lg text-left">
                    {content}
                  </button>
                ) : content}
                <button
                  type="button"
                  aria-label={`Xóa thông báo: ${item.title}`}
                  title="Xóa thông báo"
                  disabled={deletingId === item.id}
                  onClick={(event) => deleteNotification(event, item)}
                  onKeyDown={(event) => {
                    if (!dashboard || event.key !== "Escape") event.stopPropagation()
                  }}
                  className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:cursor-wait disabled:opacity-50"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            })}
          </div>
        </div>
      )}
    </div>
  )
}
