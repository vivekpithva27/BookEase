import { Bell, Check, CheckCheck, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import {
  deleteNotification,
  getUnreadCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/notificationApi.ts'
import type {
  NotificationItem,
  RelatedEntityType,
} from '../../types/notification.ts'
import { cn } from '../../utils/cn.ts'

export interface NotificationBellProps {
  onViewAll: () => void
  onNavigateEntity?: (type: RelatedEntityType, id?: string) => void
}

export function NotificationBell({
  onViewAll,
  onNavigateEntity,
}: NotificationBellProps) {
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const [unreadCount, setUnreadCount] = useState(0)
  const [items, setItems] = useState<NotificationItem[]>([])
  const [loading, setLoading] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  // Polling fallback every 15s + window focus refresh
  useEffect(() => {
    let mounted = true
    const poll = () => {
      getUnreadCount()
        .then((res) => {
          if (mounted) setUnreadCount(res.data.unreadCount)
        })
        .catch(() => {})
    }
    poll()
    const timer = setInterval(poll, 15000)
    window.addEventListener('focus', poll)
    return () => {
      mounted = false
      clearInterval(timer)
      window.removeEventListener('focus', poll)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    let mounted = true
    listNotifications({ filter, limit: 8 })
      .then((res) => {
        if (!mounted) return
        setItems(res.data.notifications)
        setUnreadCount(res.data.unreadCount)
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [open, filter])

  useEffect(() => {
    if (!open) return
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false)
      }
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [open])

  const handleMarkRead = async (item: NotificationItem) => {
    if (!item.isRead) {
      await markNotificationRead(item.id).catch(() => {})
      setItems((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)),
      )
      setUnreadCount((c) => Math.max(0, c - 1))
    }
    if (onNavigateEntity) {
      setOpen(false)
      onNavigateEntity(item.relatedEntityType, item.relatedEntityId)
    }
  }

  const handleMarkAll = async () => {
    await markAllNotificationsRead().catch(() => {})
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })))
    setUnreadCount(0)
  }

  const handleDelete = async (id: string, wasUnread: boolean) => {
    await deleteNotification(id).catch(() => {})
    setItems((prev) => prev.filter((n) => n.id !== id))
    if (wasUnread) setUnreadCount((c) => Math.max(0, c - 1))
  }

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        title="Notifications"
        className="relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface text-text-secondary shadow-xs transition-colors hover:border-border-strong hover:bg-surface-subtle hover:text-foreground"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="animate-modal-enter absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-xl border border-border bg-surface-elevated shadow-lg sm:w-96">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-foreground">
                Notifications
              </span>
              <div className="inline-flex rounded-md border border-border bg-surface-subtle p-0.5 text-[11px]">
                {(['all', 'unread'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFilter(f)}
                    className={cn(
                      'cursor-pointer rounded px-2 py-0.5 capitalize',
                      filter === f
                        ? 'bg-surface font-semibold text-foreground shadow-xs'
                        : 'text-text-secondary',
                    )}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void handleMarkAll()}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-primary hover:text-primary-hover"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-border">
            {loading ? (
              <p className="p-6 text-center text-xs text-text-secondary">
                Loading notifications...
              </p>
            ) : items.length === 0 ? (
              <p className="p-6 text-center text-xs text-text-secondary">
                {filter === 'unread'
                  ? 'No unread notifications.'
                  : 'No notifications yet.'}
              </p>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className={cn(
                    'flex items-start gap-2.5 px-4 py-3 transition-colors hover:bg-surface-subtle/60',
                    !item.isRead && 'bg-primary-soft/25',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => void handleMarkRead(item)}
                    className="min-w-0 flex-1 cursor-pointer text-left"
                  >
                    <div className="flex items-center gap-1.5">
                      {!item.isRead && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
                      )}
                      <p className="truncate text-xs font-semibold text-foreground">
                        {item.title}
                      </p>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-xs text-text-secondary">
                      {item.message}
                    </p>
                    <p className="mt-1 text-[10px] text-text-muted">
                      {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </button>

                  <div className="flex shrink-0 items-center gap-1">
                    {!item.isRead && (
                      <button
                        type="button"
                        aria-label="Mark read"
                        onClick={() => void handleMarkRead(item)}
                        className="cursor-pointer rounded p-1 text-text-muted hover:bg-surface-subtle hover:text-primary"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label="Delete notification"
                      onClick={() => void handleDelete(item.id, !item.isRead)}
                      className="cursor-pointer rounded p-1 text-text-muted hover:bg-danger-soft hover:text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="border-t border-border bg-surface-subtle/50 px-4 py-2.5 text-center">
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                onViewAll()
              }}
              className="cursor-pointer text-xs font-semibold text-primary hover:text-primary-hover"
            >
              View all notifications
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
