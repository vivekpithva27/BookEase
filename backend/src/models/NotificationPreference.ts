import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose'

export interface SafeNotificationPreference {
  userId: string
  emailNotifications: boolean
  inAppNotifications: boolean
  appointmentReminders: boolean
  paymentNotifications: boolean
  marketingNotifications: boolean
  updatedAt: string
}

export interface INotificationPreference {
  userId: Types.ObjectId
  emailNotifications: boolean
  inAppNotifications: boolean
  appointmentReminders: boolean
  paymentNotifications: boolean
  marketingNotifications: boolean
  createdAt: Date
  updatedAt: Date
}

export interface INotificationPreferenceDocument
  extends INotificationPreference,
    Document {
  toSafePreference(): SafeNotificationPreference
}

const notificationPreferenceSchema = new Schema<INotificationPreferenceDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    emailNotifications: { type: Boolean, default: true },
    inAppNotifications: { type: Boolean, default: true },
    appointmentReminders: { type: Boolean, default: true },
    paymentNotifications: { type: Boolean, default: true },
    marketingNotifications: { type: Boolean, default: false },
  },
  { timestamps: true },
)

notificationPreferenceSchema.methods.toSafePreference =
  function toSafePreference(
    this: INotificationPreferenceDocument,
  ): SafeNotificationPreference {
    return {
      userId: String(this.userId),
      emailNotifications: this.emailNotifications,
      inAppNotifications: this.inAppNotifications,
      appointmentReminders: this.appointmentReminders,
      paymentNotifications: this.paymentNotifications,
      marketingNotifications: this.marketingNotifications,
      updatedAt: this.updatedAt.toISOString(),
    }
  }

export const NotificationPreference: Model<INotificationPreferenceDocument> =
  mongoose.models.NotificationPreference ??
  mongoose.model<INotificationPreferenceDocument>(
    'NotificationPreference',
    notificationPreferenceSchema,
  )
