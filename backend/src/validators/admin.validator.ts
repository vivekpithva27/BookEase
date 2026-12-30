import { z } from 'zod'

export const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
  reason: z.string().trim().max(300).optional().default(''),
})

export const updateBusinessStatusSchema = z.object({
  businessStatus: z.enum(['active', 'suspended', 'inactive']),
  reason: z.string().trim().max(300).optional().default(''),
})

export const updatePlatformSettingsSchema = z.object({
  platformName: z.string().trim().min(2).max(80),
  supportEmail: z.string().trim().email(),
  supportPhone: z.string().trim().max(30).optional().default(''),
  defaultTimezone: z.string().trim().min(2).max(80),
  maintenanceMode: z.boolean(),
  platformNotificationsEnabled: z.boolean(),
})

export type UpdateUserStatusInput = z.infer<typeof updateUserStatusSchema>
export type UpdateBusinessStatusInput = z.infer<typeof updateBusinessStatusSchema>
export type UpdatePlatformSettingsInput = z.infer<
  typeof updatePlatformSettingsSchema
>
