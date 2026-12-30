import { z } from 'zod'
import { APPOINTMENT_STATUSES } from '../types/appointment.js'

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/

export const createBookingSchema = z.object({
  businessId: z.string().trim().min(1, 'Business selection is required.'),
  serviceId: z.string().trim().min(1, 'Service selection is required.'),
  staffId: z.string().trim().optional().default('any'),
  appointmentDate: z
    .string()
    .trim()
    .regex(DATE_REGEX, 'Appointment date must be in YYYY-MM-DD format.'),
  startTime: z
    .string()
    .trim()
    .regex(TIME_REGEX, 'Start time must be in HH:MM format.'),
  customerDetails: z.object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Customer name must be at least 2 characters.')
      .max(100, 'Customer name must be at most 100 characters.'),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Please enter a valid email address.'),
    phone: z
      .string()
      .trim()
      .regex(/^[+\d][\d\s()-]{6,20}$/, 'Please enter a valid phone number.'),
  }),
  notes: z
    .string()
    .trim()
    .max(1000, 'Notes must be at most 1000 characters.')
    .optional()
    .default(''),
})

export const cancelBookingSchema = z.object({
  reason: z
    .string()
    .trim()
    .max(500, 'Cancellation reason must be at most 500 characters.')
    .optional()
    .default(''),
})

export const rescheduleBookingSchema = z.object({
  appointmentDate: z
    .string()
    .trim()
    .regex(DATE_REGEX, 'Appointment date must be in YYYY-MM-DD format.'),
  startTime: z
    .string()
    .trim()
    .regex(TIME_REGEX, 'Start time must be in HH:MM format.'),
})

export const updateAppointmentStatusSchema = z.object({
  status: z.enum(APPOINTMENT_STATUSES, {
    error: 'Invalid appointment status.',
  }),
})

export type CreateBookingInput = z.infer<typeof createBookingSchema>
export type CancelBookingInput = z.infer<typeof cancelBookingSchema>
export type RescheduleBookingInput = z.infer<typeof rescheduleBookingSchema>
export type UpdateAppointmentStatusInput = z.infer<typeof updateAppointmentStatusSchema>
