import { z } from 'zod'
import { SERVICE_CURRENCIES, SERVICE_STATUSES } from '../types/service.js'

const optionalImageSchema = z
  .string()
  .trim()
  .max(2048, 'Image URL must be at most 2048 characters.')
  .refine(
    (value) => value === '' || /^https?:\/\/.+/i.test(value),
    'Service image must be a valid http:// or https:// URL.',
  )
  .optional()
  .default('')

const serviceBaseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Service name must be at least 2 characters.')
    .max(120, 'Service name must be at most 120 characters.'),
  category: z
    .string()
    .trim()
    .min(2, 'Category must be at least 2 characters.')
    .max(80, 'Category must be at most 80 characters.')
    .optional()
    .default('General'),
  description: z
    .string()
    .trim()
    .max(1000, 'Description must be at most 1000 characters.')
    .optional()
    .default(''),
  image: optionalImageSchema,
  duration: z.coerce
    .number({ error: 'Duration must be a number.' })
    .int('Duration must be a whole number of minutes.')
    .min(5, 'Duration must be at least 5 minutes.')
    .max(1440, 'Duration cannot exceed 1440 minutes.'),
  price: z.coerce
    .number({ error: 'Price must be a number.' })
    .min(0, 'Price cannot be negative.')
    .max(10000000, 'Price exceeds maximum allowed value.'),
  currency: z.enum(SERVICE_CURRENCIES).optional().default('INR'),
  bufferBefore: z.coerce
    .number({ error: 'Buffer before must be a number.' })
    .int('Buffer before must be a whole number of minutes.')
    .min(0, 'Buffer before cannot be negative.')
    .max(240, 'Buffer before cannot exceed 240 minutes.')
    .optional()
    .default(0),
  bufferAfter: z.coerce
    .number({ error: 'Buffer after must be a number.' })
    .int('Buffer after must be a whole number of minutes.')
    .min(0, 'Buffer after cannot be negative.')
    .max(240, 'Buffer after cannot exceed 240 minutes.')
    .optional()
    .default(0),
  advanceBookingDays: z.coerce
    .number({ error: 'Advance booking days must be a number.' })
    .int('Advance booking days must be a whole number.')
    .min(1, 'Maximum advance booking days must be at least 1.')
    .max(365, 'Maximum advance booking days cannot exceed 365.')
    .optional()
    .default(30),
  minimumAdvanceHours: z.coerce
    .number({ error: 'Minimum advance hours must be a number.' })
    .int('Minimum advance hours must be a whole number.')
    .min(0, 'Minimum advance hours cannot be negative.')
    .max(720, 'Minimum advance hours cannot exceed 720.')
    .optional()
    .default(2),
  status: z.enum(SERVICE_STATUSES).optional().default('active'),
})

export const createServiceSchema = serviceBaseSchema
export const updateServiceSchema = serviceBaseSchema

export const updateServiceStatusSchema = z.object({
  status: z.enum(SERVICE_STATUSES, {
    error: 'Status must be either active or inactive.',
  }),
})

export type CreateServiceInput = z.infer<typeof createServiceSchema>
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>
export type UpdateServiceStatusInput = z.infer<typeof updateServiceStatusSchema>
