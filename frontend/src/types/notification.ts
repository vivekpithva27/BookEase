export type NotificationType =
  | 'appointment_booked'
  | 'appointment_confirmed'
  | 'appointment_cancelled'
  | 'appointment_rescheduled'
  | 'appointment_reminder'
  | 'payment_received'
  | 'payment_failed'
  | 'invoice_generated'
  | 'system_announcement'

export type RelatedEntityType = 'appointment' | 'payment' | 'invoice' | 'system'

export interface NotificationItem {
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

export interface NotificationPreferences {
  userId: string
  emailNotifications: boolean
  inAppNotifications: boolean
  appointmentReminders: boolean
  paymentNotifications: boolean
  marketingNotifications: boolean
  updatedAt: string
}
