import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose'

export const NOTIFICATION_TYPES = [
  'appointment_booked',
  'appointment_confirmed',
  'appointment_cancelled',
  'appointment_rescheduled',
  'appointment_reminder',
  'payment_received',
  'payment_failed',
  'invoice_generated',
  'system_announcement',
] as const

export type NotificationType = (typeof NOTIFICATION_TYPES)[number]

export const RELATED_ENTITY_TYPES = [
  'appointment',
  'payment',
  'invoice',
  'system',
] as const

export type RelatedEntityType = (typeof RELATED_ENTITY_TYPES)[number]

export interface SafeNotification {
  id: string
  recipientId: string
  workspaceId: string
  title: string
  message: string
  type: NotificationType
  relatedEntityId?: string
  relatedEntityType: RelatedEntityType
  isRead: boolean
  readAt?: string
  createdAt: string
}

export interface INotification {
  recipientId: Types.ObjectId
  workspaceId: Types.ObjectId
  title: string
  message: string
  type: NotificationType
  relatedEntityId?: string
  relatedEntityType: RelatedEntityType
  dedupeKey?: string
  isRead: boolean
  readAt?: Date
  createdAt: Date
  updatedAt: Date
}

export interface INotificationDocument extends INotification, Document {
  toSafeNotification(): SafeNotification
}

const notificationSchema = new Schema<INotificationDocument>(
  {
    recipientId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 600,
    },
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      required: true,
      index: true,
    },
    relatedEntityId: {
      type: String,
      trim: true,
    },
    relatedEntityType: {
      type: String,
      enum: RELATED_ENTITY_TYPES,
      default: 'system',
    },
    dedupeKey: {
      type: String,
      trim: true,
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    readAt: {
      type: Date,
    },
  },
  { timestamps: true },
)

notificationSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 })
notificationSchema.index(
  { recipientId: 1, dedupeKey: 1 },
  { unique: true, sparse: true },
)

notificationSchema.methods.toSafeNotification = function toSafeNotification(
  this: INotificationDocument,
): SafeNotification {
  return {
    id: String(this._id),
    recipientId: String(this.recipientId),
    workspaceId: String(this.workspaceId),
    title: this.title,
    message: this.message,
    type: this.type,
    ...(this.relatedEntityId ? { relatedEntityId: this.relatedEntityId } : {}),
    relatedEntityType: this.relatedEntityType,
    isRead: this.isRead,
    ...(this.readAt ? { readAt: this.readAt.toISOString() } : {}),
    createdAt: this.createdAt.toISOString(),
  }
}

export const Notification: Model<INotificationDocument> =
  mongoose.models.Notification ??
  mongoose.model<INotificationDocument>('Notification', notificationSchema)
