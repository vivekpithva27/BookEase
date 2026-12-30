import type { Request, Response } from 'express'
import {
  deleteNotification,
  getOrCreatePreferences,
  getUnreadNotificationCount,
  listUserNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  updatePreferences,
} from '../services/notification.service.js'
import type { UpdateNotificationPreferencesInput } from '../validators/notification.validator.js'

export async function listNotificationsHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const page = Number.parseInt(String(req.query.page ?? '1'), 10) || 1
  const limit = Number.parseInt(String(req.query.limit ?? '15'), 10) || 15
  const filter = req.query.filter === 'unread' ? 'unread' : 'all'

  const result = await listUserNotifications(req.user!.id, {
    filter,
    page,
    limit,
  })

  res.status(200).json({
    success: true,
    message: 'Notifications retrieved.',
    data: result,
  })
}

export async function getUnreadCountHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const unreadCount = await getUnreadNotificationCount(req.user!.id)

  res.status(200).json({
    success: true,
    message: 'Unread count retrieved.',
    data: { unreadCount },
  })
}

export async function markNotificationReadHandler(
  req: Request<{ id: string }>,
  res: Response,
): Promise<void> {
  const notification = await markNotificationRead(req.user!.id, req.params.id)

  res.status(200).json({
    success: true,
    message: 'Notification marked as read.',
    data: { notification },
  })
}

export async function markAllReadHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const modifiedCount = await markAllNotificationsRead(req.user!.id)

  res.status(200).json({
    success: true,
    message: 'All notifications marked as read.',
    data: { modifiedCount },
  })
}

export async function deleteNotificationHandler(
  req: Request<{ id: string }>,
  res: Response,
): Promise<void> {
  await deleteNotification(req.user!.id, req.params.id)

  res.status(200).json({
    success: true,
    message: 'Notification deleted.',
    data: null,
  })
}

export async function getPreferencesHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const preferences = await getOrCreatePreferences(req.user!.id)

  res.status(200).json({
    success: true,
    message: 'Notification preferences retrieved.',
    data: { preferences },
  })
}

export async function updatePreferencesHandler(
  req: Request<unknown, unknown, UpdateNotificationPreferencesInput>,
  res: Response,
): Promise<void> {
  const preferences = await updatePreferences(req.user!.id, req.body)

  res.status(200).json({
    success: true,
    message: 'Notification preferences updated.',
    data: { preferences },
  })
}
