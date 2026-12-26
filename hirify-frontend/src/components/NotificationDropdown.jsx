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
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [])

  const openNotification = async (item) => {
    if (!item.isRead) {
      await notificationApi.markRead(item.id)
      setUnread((value) => Math.max(0, value - 1))
      setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, isRead: true } : entry))
    }
    setOpen(false)
    if (item.referenceUrl) navigate(item.referenceUrl)
    else trigger.current?.focus()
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
    // Keep focus inside the dropdown before disabling/removing the delete button.
    if (event.currentTarget === document.activeElement) trigger.current?.focus()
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

  return (
    <div
      ref={ref}
      className={dashboard ? 'sm:relative' : 'relative'}
      onBlur={open ? (event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      } : undefined}
      onKeyDown={open ? (event) => {
        if (event.key === 'Escape' && !event.defaultPrevented) {
          event.preventDefault()
          setOpen(false)
          trigger.current?.focus()
        }
      } : undefined}
    >
      <button ref={trigger} type="button" aria-label="Thông báo" aria-expanded={open}
        aria-controls={open ? panelId : undefined} onClick={() => setOpen((value) => !value)}
        className={dashboard ? 'workspace-ui-notif-trigger' : 'relative grid h-11 w-11 place-items-center rounded-lg text-muted hover:bg-jade-50 hover:text-ink'}>
        <Bell size={18} aria-hidden="true" />
        {unread > 0 && <span className="notification-count">{unread > 99 ? '99+' : unread}</span>}
      </button>
      {open && (
        <section id={panelId} aria-label="Thông báo" className={`notification-panel ${dashboard ? 'notification-panel--dashboard' : ''}`}>
          <div className="notification-heading">
            <div>
              <h2 className="font-semibold">Thông báo</h2>
              <p className="text-muted">{unread} chưa đọc</p>
            </div>
            <button type="button" onClick={markAll} className="notification-mark-all">Đánh dấu tất cả đã đọc</button>
          </div>
          {error && <p className="notification-error" role="alert">{error}</p>}
          {items.length === 0 ? <p className="p-6 text-center text-muted">Bạn chưa có thông báo nào.</p> : (
            <ul className="notification-list">
              {items.map((item) => {
                const Icon = icons[item.type] || Bell
                return (
                  <li key={item.id} className="notification-row" data-unread={!item.isRead}>
                    <button type="button" onClick={() => openNotification(item)} className="notification-open">
                      <span className="notification-icon"><Icon size={16} aria-hidden="true" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{item.title}</span>
                        <span className="block text-muted">{item.content}</span>
                        <span className="block text-muted">{relativeTime(item.createdAt)}</span>
                        {!item.isRead && <span className="sr-only">Chưa đọc</span>}
                      </span>
                    </button>
                    <button type="button" aria-label={`Xóa thông báo: ${item.title}`} title="Xóa thông báo"
                      className="notification-delete" disabled={deletingId === item.id}
                      onClick={(event) => deleteNotification(event, item)}>
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  )
}
