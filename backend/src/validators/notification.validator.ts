import { z } from 'zod'

export const updateNotificationPreferencesSchema = z.object({
  emailNotifications: z.boolean(),
  inAppNotifications: z.boolean(),
  appointmentReminders: z.boolean(),
  paymentNotifications: z.boolean(),
  marketingNotifications: z.boolean(),
})

export type UpdateNotificationPreferencesInput = z.infer<
  typeof updateNotificationPreferencesSchema
>
