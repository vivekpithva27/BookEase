import { AlertCircle, Bell, Check, CheckCheck, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  LoadingBlock,
  Pagination,
  Tabs,
} from '../components/common/index.ts'
import { PageHeader } from '../components/layout/index.ts'
import { useToast } from '../hooks/useToast.ts'
import { ApiClientError } from '../services/api.ts'
import {
  deleteNotification,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notificationApi.ts'
import type {
  NotificationItem,
  RelatedEntityType,
} from '../types/notification.ts'

export interface NotificationsPageProps {
  onNavigateEntity?: (type: RelatedEntityType, id?: string) => void
}

export function NotificationsPage({ onNavigateEntity }: NotificationsPageProps) {
  const { addToast } = useToast()

  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [page, setPage] = useState(1)
  const [totalItems, setTotalItems] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)

  const reload = useCallback(() => setRefreshTick((t) => t + 1), [])

  useEffect(() => {
    let mounted = true
    listNotifications({ filter, page, limit: 15 })
      .then((res) => {
        if (!mounted) return
        setNotifications(res.data.notifications)
        setUnreadCount(res.data.unreadCount)
        setTotalItems(res.data.pagination.totalItems)
        setTotalPages(res.data.pagination.totalPages)
        setError(null)
      })
      .catch((err: unknown) => {
        if (mounted) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : 'Failed to load notifications.',
          )
        }
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [filter, page, refreshTick])

  const handleMarkAll = async () => {
    await markAllNotificationsRead()
    addToast({ variant: 'success', title: 'All notifications marked as read' })
    reload()
  }

  const handleMarkRead = async (item: NotificationItem) => {
    if (!item.isRead) {
      await markNotificationRead(item.id)
      reload()
    }
    if (onNavigateEntity) {
      onNavigateEntity(item.relatedEntityType, item.relatedEntityId)
    }
  }

  const handleDelete = async (id: string) => {
    await deleteNotification(id)
    addToast({ variant: 'info', title: 'Notification removed' })
    reload()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description="Stay updated on appointments, reminders, payments, and invoices."
        badge={
          unreadCount > 0 ? (
            <Badge variant="primary" dot>
              {unreadCount} unread
            </Badge>
          ) : undefined
        }
        actions={
          unreadCount > 0 ? (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<CheckCheck className="h-4 w-4" />}
              onClick={() => void handleMarkAll()}
            >
              Mark All Read
            </Button>
          ) : undefined
        }
      />

      <Card>
        <CardContent className="space-y-4 p-5 sm:p-6">
          <Tabs
            activeTab={filter}
            onChange={(id) => {
              setFilter(id as 'all' | 'unread')
              setPage(1)
            }}
            items={[
              { id: 'all', label: 'All Notifications' },
              { id: 'unread', label: 'Unread', badge: unreadCount },
            ]}
          />

          {loading ? (
            <LoadingBlock title="Loading notifications..." />
          ) : error ? (
            <div
              role="alert"
              className="flex items-center justify-between rounded-xl border border-danger-border bg-danger-soft p-4 text-sm text-danger-text"
            >
              <span className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                {error}
              </span>
              <Button variant="outline" size="sm" onClick={reload}>
                Retry
              </Button>
            </div>
          ) : notifications.length === 0 ? (
            <EmptyState
              icon={<Bell className="h-6 w-6" />}
              title={
                filter === 'unread'
                  ? 'No unread notifications'
                  : 'No notifications yet'
              }
              description="Notifications about bookings, reminders, and payments will appear here."
            />
          ) : (
            <>
              <div className="divide-y divide-border rounded-xl border border-border">
                {notifications.map((item) => (
                  <div
                    key={item.id}
                    className={`flex items-start justify-between gap-4 p-4 ${
                      !item.isRead ? 'bg-primary-soft/20' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => void handleMarkRead(item)}
                      className="min-w-0 flex-1 cursor-pointer text-left"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        {!item.isRead && (
                          <span className="h-2 w-2 rounded-full bg-primary" />
                        )}
                        <p className="text-sm font-semibold text-foreground">
                          {item.title}
                        </p>
                        <Badge variant="neutral" size="sm">
                          {item.type.replace(/_/g, ' ')}
                        </Badge>
                      </div>
                      <p className="mt-1 text-sm text-text-secondary">
                        {item.message}
                      </p>
                      <p className="mt-1.5 text-xs text-text-muted">
                        {new Date(item.createdAt).toLocaleString()}
                      </p>
                    </button>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {!item.isRead && (
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<Check className="h-3.5 w-3.5" />}
                          onClick={() => void handleMarkRead(item)}
                        >
                          Read
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label="Delete notification"
                        onClick={() => void handleDelete(item.id)}
                      >
                        <Trash2 className="h-4 w-4 text-danger" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              <Pagination
                currentPage={page}
                totalPages={totalPages}
                totalItems={totalItems}
                pageSize={15}
                onPageChange={setPage}
              />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
