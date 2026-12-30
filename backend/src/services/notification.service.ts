import mongoose from 'mongoose'
import {
  Notification,
  type NotificationType,
  type RelatedEntityType,
  type SafeNotification,
} from '../models/Notification.js'
import {
  NotificationPreference,
  type SafeNotificationPreference,
} from '../models/NotificationPreference.js'
import { User } from '../models/User.js'
import { AppError } from '../utils/AppError.js'
import { sendNotificationEmail } from '../utils/email.js'
import type { UpdateNotificationPreferencesInput } from '../validators/notification.validator.js'

export async function getOrCreatePreferences(
  userId: string,
): Promise<SafeNotificationPreference> {
  const userObjectId = new mongoose.Types.ObjectId(userId)
  let pref = await NotificationPreference.findOne({ userId: userObjectId })
  if (!pref) {
    pref = await NotificationPreference.create({ userId: userObjectId })
  }
  return pref.toSafePreference()
}

export async function updatePreferences(
  userId: string,
  input: UpdateNotificationPreferencesInput,
): Promise<SafeNotificationPreference> {
  const userObjectId = new mongoose.Types.ObjectId(userId)
  const updated = await NotificationPreference.findOneAndUpdate(
    { userId: userObjectId },
    { $set: input },
    { upsert: true, returnDocument: 'after', runValidators: true },
  )
  return updated.toSafePreference()
}

export interface CreateNotificationParams {
  recipientId: string
  workspaceId: string
  title: string
  message: string
  type: NotificationType
  relatedEntityId?: string
  relatedEntityType?: RelatedEntityType
  dedupeKey?: string
  emailSubject?: string
}

export async function dispatchNotification(
  params: CreateNotificationParams,
): Promise<SafeNotification | null> {
  const recipientObjectId = new mongoose.Types.ObjectId(params.recipientId)
  const workspaceObjectId = new mongoose.Types.ObjectId(params.workspaceId)

  const prefs = await getOrCreatePreferences(params.recipientId)

  const isReminder = params.type === 'appointment_reminder'
  const isPayment =
    params.type === 'payment_received' ||
    params.type === 'payment_failed' ||
    params.type === 'invoice_generated'

  if (isReminder && !prefs.appointmentReminders) {
    return null
  }
  if (isPayment && !prefs.paymentNotifications) {
    return null
  }

  let createdDoc: SafeNotification | null = null

  if (prefs.inAppNotifications) {
    try {
      const doc = await Notification.create({
        recipientId: recipientObjectId,
        workspaceId: workspaceObjectId,
        title: params.title,
        message: params.message,
        type: params.type,
        ...(params.relatedEntityId
          ? { relatedEntityId: params.relatedEntityId }
          : {}),
        relatedEntityType: params.relatedEntityType ?? 'system',
        ...(params.dedupeKey ? { dedupeKey: params.dedupeKey } : {}),
      })
      createdDoc = doc.toSafeNotification()
    } catch (err) {
      // Duplicate dedupeKey means this exact event/reminder was already delivered.
      if ((err as { code?: number }).code === 11000) {
        return null
      }
      throw err
    }
  }

  if (prefs.emailNotifications) {
    const user = await User.findById(recipientObjectId).select('email').lean()
    if (user?.email) {
      await sendNotificationEmail({
        to: user.email,
        subject: params.emailSubject ?? params.title,
        heading: params.title,
        bodyText: params.message,
      })
    }
  }

  return createdDoc
}

export async function listUserNotifications(
  userId: string,
  query: { filter?: 'all' | 'unread'; page: number; limit: number },
) {
  const recipientId = new mongoose.Types.ObjectId(userId)
  const filter: Record<string, unknown> = { recipientId }
  if (query.filter === 'unread') {
    filter.isRead = false
  }

  const page = Math.max(1, query.page)
  const limit = Math.min(50, Math.max(1, query.limit))
  const skip = (page - 1) * limit

  const [docs, totalItems, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipientId, isRead: false }),
  ])

  const totalPages = Math.max(1, Math.ceil(totalItems / limit))
  return {
    notifications: docs.map((d) => d.toSafeNotification()),
    unreadCount,
    pagination: {
      page: Math.min(page, totalPages),
      limit,
      totalItems,
      totalPages,
    },
  }
}

export async function getUnreadNotificationCount(
  userId: string,
): Promise<number> {
  return Notification.countDocuments({
    recipientId: new mongoose.Types.ObjectId(userId),
    isRead: false,
  })
}

export async function markNotificationRead(
  userId: string,
  notificationId: string,
): Promise<SafeNotification> {
  if (!mongoose.isValidObjectId(notificationId)) {
    throw new AppError('Invalid notification identifier.', 400)
  }

  const doc = await Notification.findOneAndUpdate(
    {
      _id: notificationId,
      recipientId: new mongoose.Types.ObjectId(userId),
    },
    { $set: { isRead: true, readAt: new Date() } },
    { returnDocument: 'after' },
  )

  if (!doc) {
    throw new AppError('Notification not found.', 404)
  }

  return doc.toSafeNotification()
}

export async function markAllNotificationsRead(userId: string): Promise<number> {
  const result = await Notification.updateMany(
    {
      recipientId: new mongoose.Types.ObjectId(userId),
      isRead: false,
    },
    { $set: { isRead: true, readAt: new Date() } },
  )
  return result.modifiedCount
}

export async function deleteNotification(
  userId: string,
  notificationId: string,
): Promise<void> {
  if (!mongoose.isValidObjectId(notificationId)) {
    throw new AppError('Invalid notification identifier.', 400)
  }

  const deleted = await Notification.findOneAndDelete({
    _id: notificationId,
    recipientId: new mongoose.Types.ObjectId(userId),
  })

  if (!deleted) {
    throw new AppError('Notification not found.', 404)
  }
}
