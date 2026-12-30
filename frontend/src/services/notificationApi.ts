import type { ApiResponse } from '../types/api.ts'
import type {
  NotificationItem,
  NotificationPreferences,
} from '../types/notification.ts'
import { apiRequest } from './api.ts'

export function listNotifications(params?: {
  filter?: 'all' | 'unread'
  page?: number
  limit?: number
}): Promise<
  ApiResponse<{
    notifications: NotificationItem[]
    unreadCount: number
    pagination: {
      page: number
      limit: number
      totalItems: number
      totalPages: number
    }
  }>
> {
  const query = new URLSearchParams()
  if (params?.filter) query.set('filter', params.filter)
  if (params?.page) query.set('page', String(params.page))
  if (params?.limit) query.set('limit', String(params.limit))
  const qs = query.toString()
  return apiRequest(`/notifications${qs ? `?${qs}` : ''}`)
}

export function getUnreadCount(): Promise<
  ApiResponse<{ unreadCount: number }>
> {
  return apiRequest('/notifications/unread-count')
}

export function markNotificationRead(
  id: string,
): Promise<ApiResponse<{ notification: NotificationItem }>> {
  return apiRequest(`/notifications/${encodeURIComponent(id)}/read`, {
    method: 'PATCH',
  })
}

export function markAllNotificationsRead(): Promise<
  ApiResponse<{ modifiedCount: number }>
> {
  return apiRequest('/notifications/read-all', { method: 'PATCH' })
}

export function deleteNotification(id: string): Promise<ApiResponse<null>> {
  return apiRequest(`/notifications/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export function getNotificationPreferences(): Promise<
  ApiResponse<{ preferences: NotificationPreferences }>
> {
  return apiRequest('/notifications/preferences')
}

export function updateNotificationPreferences(
  payload: Omit<NotificationPreferences, 'userId' | 'updatedAt'>,
): Promise<ApiResponse<{ preferences: NotificationPreferences }>> {
  return apiRequest('/notifications/preferences', {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}
