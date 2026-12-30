import { z } from 'zod'
import { PAYMENT_METHODS, PAYMENT_STATUSES } from '../types/payment.js'

export const recordOfflinePaymentSchema = z.object({
  appointmentId: z.string().trim().min(1, 'Appointment is required.'),
  paymentMethod: z.enum(PAYMENT_METHODS, {
    error: 'Invalid payment method.',
  }),
  paymentStatus: z.enum(['paid', 'pending']).optional().default('paid'),
  transactionReference: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(500).optional().default(''),
})

export const updatePaymentStatusSchema = z.object({
  paymentStatus: z.enum(PAYMENT_STATUSES, {
    error: 'Invalid payment status.',
  }),
  paymentMethod: z.enum(PAYMENT_METHODS).optional(),
  transactionReference: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(500).optional(),
  refundAmount: z.coerce.number().min(0).optional(),
  refundReason: z.string().trim().max(300).optional(),
})

export const createInvoiceSchema = z.object({
  appointmentId: z.string().trim().min(1, 'Appointment is required.'),
  discount: z.coerce.number().min(0).optional().default(0),
})

export type RecordOfflinePaymentInput = z.infer<
  typeof recordOfflinePaymentSchema
>
export type UpdatePaymentStatusInput = z.infer<
  typeof updatePaymentStatusSchema
>
export type CreateInvoiceInput = z.infer<typeof createInvoiceSchema>
