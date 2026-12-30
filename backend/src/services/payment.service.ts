import crypto from 'node:crypto'
import mongoose from 'mongoose'
import { Appointment } from '../models/Appointment.js'
import { Invoice } from '../models/Invoice.js'
import { Payment } from '../models/Payment.js'
import { User } from '../models/User.js'
import {
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  type PaymentMethod,
  type PaymentRecordStatus,
  type SafeInvoice,
  type SafePayment,
} from '../types/payment.js'
import { AppError } from '../utils/AppError.js'
import { dispatchNotification } from './notification.service.js'
import type {
  CreateInvoiceInput,
  RecordOfflinePaymentInput,
  UpdatePaymentStatusInput,
} from '../validators/payment.validator.js'

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function generateTransactionId(): string {
  return `TXN-${Date.now().toString(36).toUpperCase()}-${crypto
    .randomBytes(3)
    .toString('hex')
    .toUpperCase()}`
}

async function generateInvoiceNumber(
  workspaceId: mongoose.Types.ObjectId,
): Promise<string> {
  const ym = new Date().toISOString().slice(0, 7).replace('-', '')
  const count = await Invoice.countDocuments({ workspaceId })
  const seq = String(count + 1).padStart(4, '0')
  return `INV-${ym}-${seq}`
}

export async function listPayments(
  ownerId: string,
  query: {
    search?: string
    status?: string
    method?: string
    startDate?: string
    endDate?: string
    page: number
    limit: number
  },
) {
  const workspaceId = new mongoose.Types.ObjectId(ownerId)
  const filter: Record<string, unknown> = { workspaceId }

  if (
    query.status &&
    query.status !== 'all' &&
    (PAYMENT_STATUSES as readonly string[]).includes(query.status)
  ) {
    filter.paymentStatus = query.status as PaymentRecordStatus
  }

  if (
    query.method &&
    query.method !== 'all' &&
    (PAYMENT_METHODS as readonly string[]).includes(query.method)
  ) {
    filter.paymentMethod = query.method as PaymentMethod
  }

  if (query.startDate || query.endDate) {
    const dateRange: Record<string, Date> = {}
    if (query.startDate) {
      dateRange.$gte = new Date(`${query.startDate}T00:00:00.000Z`)
    }
    if (query.endDate) {
      dateRange.$lte = new Date(`${query.endDate}T23:59:59.999Z`)
    }
    filter.createdAt = dateRange
  }

  if (query.search && query.search.trim().length > 0) {
    const pattern = new RegExp(escapeRegExp(query.search.trim()), 'i')
    filter.$or = [
      { transactionId: pattern },
      { 'customerSnapshot.fullName': pattern },
      { 'customerSnapshot.email': pattern },
    ]
  }

  const page = Math.max(1, query.page)
  const limit = Math.min(50, Math.max(1, query.limit))
  const skip = (page - 1) * limit

  const [docs, totalItems, statsAgg] = await Promise.all([
    Payment.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Payment.countDocuments(filter),
    Payment.aggregate<{
      _id: PaymentRecordStatus
      totalAmount: number
      totalRefunded: number
    }>([
      { $match: { workspaceId } },
      {
        $group: {
          _id: '$paymentStatus',
          totalAmount: { $sum: '$amount' },
          totalRefunded: { $sum: '$refundAmount' },
        },
      },
    ]),
  ])

  let paidAmount = 0
  let pendingPayments = 0
  let refundedAmount = 0

  for (const row of statsAgg) {
    if (row._id === 'paid') paidAmount += row.totalAmount
    if (row._id === 'pending') pendingPayments += row.totalAmount
    if (row._id === 'refunded' || row._id === 'partially_refunded') {
      refundedAmount += row.totalRefunded || row.totalAmount
    }
  }

  const totalRevenue = Math.max(0, paidAmount - refundedAmount)
  const totalPages = Math.max(1, Math.ceil(totalItems / limit))

  return {
    payments: docs.map((d) => d.toSafePayment()),
    pagination: {
      page: Math.min(page, totalPages),
      limit,
      totalItems,
      totalPages,
    },
    stats: {
      totalRevenue,
      paidAmount,
      pendingPayments,
      refundedAmount,
      currency: 'INR',
    },
  }
}

export async function getPaymentById(
  ownerId: string,
  paymentId: string,
): Promise<SafePayment> {
  if (!mongoose.isValidObjectId(paymentId)) {
    throw new AppError('Invalid payment identifier.', 400)
  }

  const payment = await Payment.findOne({
    _id: paymentId,
    workspaceId: new mongoose.Types.ObjectId(ownerId),
  })

  if (!payment) {
    throw new AppError('Payment record not found.', 404)
  }

  return payment.toSafePayment()
}

export async function ensureInvoiceForAppointment(params: {
  ownerId: string
  appointmentId: string
  discount?: number
  payment?: {
    id: mongoose.Types.ObjectId
    paymentMethod: PaymentMethod
    paymentStatus: PaymentRecordStatus
    amount: number
  }
}): Promise<SafeInvoice> {
  const workspaceId = new mongoose.Types.ObjectId(params.ownerId)
  const apptObjectId = new mongoose.Types.ObjectId(params.appointmentId)

  const existing = await Invoice.findOne({
    workspaceId,
    appointmentId: apptObjectId,
  })
  if (existing) {
    if (params.payment) {
      existing.paymentId = params.payment.id
      existing.paymentMethod = params.payment.paymentMethod
      existing.paymentStatus = params.payment.paymentStatus
      if (params.payment.paymentStatus === 'paid') {
        existing.amountPaid = existing.totalAmount
        existing.balanceDue = 0
        existing.status = 'paid'
      }
      await existing.save()
    }
    return existing.toSafeInvoice()
  }

  const [appointment, owner] = await Promise.all([
    Appointment.findOne({ _id: apptObjectId, workspaceId }),
    User.findById(workspaceId).lean(),
  ])

  if (!appointment) {
    throw new AppError('Appointment not found in your workspace.', 404)
  }

  const subtotal = appointment.priceSnapshot.amount
  const discount = Math.min(subtotal, Math.max(0, params.discount ?? 0))
  const totalAmount = Math.max(0, subtotal - discount)
  const isPaid = params.payment?.paymentStatus === 'paid'
  const amountPaid = isPaid ? totalAmount : 0
  const balanceDue = Math.max(0, totalAmount - amountPaid)

  const invoiceNumber = await generateInvoiceNumber(workspaceId)
  const now = new Date()
  const dueDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)

  const created = await Invoice.create({
    workspaceId,
    businessOwnerId: workspaceId,
    appointmentId: appointment._id,
    ...(params.payment ? { paymentId: params.payment.id } : {}),
    customerId: appointment.customerId,
    invoiceNumber,
    status: isPaid ? 'paid' : 'issued',
    issuedAt: now,
    dueDate,
    businessSnapshot: {
      businessName:
        owner?.businessName ??
        appointment.businessSnapshot.businessName ??
        'BookEase Business',
      businessType:
        owner?.businessType ?? appointment.businessSnapshot.businessType ?? '',
      location:
        owner?.businessLocation ?? appointment.businessSnapshot.location ?? '',
      email: owner?.email ?? '',
      phone: owner?.phone ?? '',
    },
    customerSnapshot: {
      fullName: appointment.customerDetails.fullName,
      email: appointment.customerDetails.email,
      phone: appointment.customerDetails.phone,
    },
    lineItems: [
      {
        description: appointment.serviceSnapshot.name,
        appointmentDate: appointment.appointmentDate,
        startTime: appointment.startTime,
        quantity: 1,
        unitPrice: subtotal,
        total: subtotal,
      },
    ],
    subtotal,
    discount,
    taxAmount: 0,
    totalAmount,
    amountPaid,
    balanceDue,
    currency: appointment.priceSnapshot.currency || 'INR',
    ...(params.payment ? { paymentMethod: params.payment.paymentMethod } : {}),
    paymentStatus: params.payment ? params.payment.paymentStatus : 'unpaid',
  })

  return created.toSafeInvoice()
}

export async function recordOfflinePayment(
  ownerId: string,
  input: RecordOfflinePaymentInput,
): Promise<{ payment: SafePayment; invoice: SafeInvoice }> {
  if (!mongoose.isValidObjectId(input.appointmentId)) {
    throw new AppError('Invalid appointment identifier.', 400)
  }

  const workspaceId = new mongoose.Types.ObjectId(ownerId)
  const appointment = await Appointment.findOne({
    _id: input.appointmentId,
    workspaceId,
  })

  if (!appointment) {
    throw new AppError('Appointment not found in your workspace.', 404)
  }

  if (appointment.status === 'cancelled' || appointment.status === 'rejected') {
    throw new AppError(
      `Cannot record payment for a ${appointment.status} appointment.`,
      400,
    )
  }

  const existing = await Payment.findOne({
    workspaceId,
    appointmentId: appointment._id,
    paymentStatus: { $in: ['pending', 'paid', 'refunded', 'partially_refunded'] },
  })

  if (existing) {
    throw new AppError(
      'A payment record already exists for this appointment.',
      409,
    )
  }

  // Always compute amount from trusted database snapshot, never from frontend
  const amount = appointment.priceSnapshot.amount
  const currency = appointment.priceSnapshot.currency || 'INR'
  const isPaid = input.paymentStatus === 'paid'

  const payment = await Payment.create({
    workspaceId,
    businessOwnerId: workspaceId,
    appointmentId: appointment._id,
    customerId: appointment.customerId,
    amount,
    currency,
    paymentMethod: input.paymentMethod,
    paymentStatus: input.paymentStatus,
    transactionId: generateTransactionId(),
    ...(isPaid ? { paidAt: new Date() } : {}),
    customerSnapshot: {
      fullName: appointment.customerDetails.fullName,
      email: appointment.customerDetails.email,
      phone: appointment.customerDetails.phone,
    },
    appointmentSnapshot: {
      serviceName: appointment.serviceSnapshot.name,
      appointmentDate: appointment.appointmentDate,
      startTime: appointment.startTime,
    },
    notes: input.notes,
  })

  if (isPaid) {
    appointment.paymentStatus = 'paid'
    await appointment.save()
  }

  const invoice = await ensureInvoiceForAppointment({
    ownerId,
    appointmentId: String(appointment._id),
    payment: {
      id: payment._id,
      paymentMethod: payment.paymentMethod,
      paymentStatus: payment.paymentStatus,
      amount: payment.amount,
    },
  })

  const safePayment = payment.toSafePayment()
  if (isPaid) {
    void Promise.all([
      dispatchNotification({
        recipientId: String(appointment.customerId),
        workspaceId: String(workspaceId),
        type: 'payment_received',
        title: 'Payment Received',
        message: `Payment of INR ${amount} (${safePayment.transactionId}) for ${appointment.serviceSnapshot.name} was recorded.`,
        relatedEntityId: safePayment.id,
        relatedEntityType: 'payment',
        dedupeKey: `paid:cust:${safePayment.id}`,
      }),
      dispatchNotification({
        recipientId: ownerId,
        workspaceId: String(workspaceId),
        type: 'payment_received',
        title: 'Payment Recorded',
        message: `Received INR ${amount} from ${appointment.customerDetails.fullName} (${safePayment.transactionId}).`,
        relatedEntityId: safePayment.id,
        relatedEntityType: 'payment',
        dedupeKey: `paid:owner:${safePayment.id}`,
      }),
      dispatchNotification({
        recipientId: String(appointment.customerId),
        workspaceId: String(workspaceId),
        type: 'invoice_generated',
        title: `Invoice ${invoice.invoiceNumber} Ready`,
        message: `Your invoice ${invoice.invoiceNumber} for INR ${invoice.totalAmount} has been generated.`,
        relatedEntityId: invoice.id,
        relatedEntityType: 'invoice',
        dedupeKey: `inv:cust:${invoice.id}`,
      }),
    ]).catch(() => {})
  }

  return {
    payment: safePayment,
    invoice,
  }
}

export async function updatePaymentStatus(
  ownerId: string,
  paymentId: string,
  input: UpdatePaymentStatusInput,
): Promise<SafePayment> {
  if (!mongoose.isValidObjectId(paymentId)) {
    throw new AppError('Invalid payment identifier.', 400)
  }

  const workspaceId = new mongoose.Types.ObjectId(ownerId)
  const payment = await Payment.findOne({ _id: paymentId, workspaceId })
  if (!payment) {
    throw new AppError('Payment record not found.', 404)
  }

  if (
    input.paymentStatus === 'refunded' ||
    input.paymentStatus === 'partially_refunded'
  ) {
    payment.refundAmount =
      input.paymentStatus === 'refunded'
        ? payment.amount
        : Math.min(payment.amount, input.refundAmount ?? 0)
    if (input.refundReason) payment.refundReason = input.refundReason
  }

  if (input.paymentMethod) {
    payment.paymentMethod = input.paymentMethod
  }
  if (input.transactionReference !== undefined) {
    payment.transactionReference = input.transactionReference
  }
  if (input.notes !== undefined) {
    payment.notes = input.notes
  }

  payment.paymentStatus = input.paymentStatus
  if (input.paymentStatus === 'paid' && !payment.paidAt) {
    payment.paidAt = new Date()
  } else if (input.paymentStatus === 'pending') {
    payment.paidAt = undefined
  }
  await payment.save()

  const appointment = await Appointment.findById(payment.appointmentId)
  if (appointment) {
    appointment.paymentStatus =
      input.paymentStatus === 'paid'
        ? 'paid'
        : input.paymentStatus === 'refunded'
          ? 'refunded'
          : 'unpaid'
    await appointment.save()
  }

  const invoice = await Invoice.findOne({
    workspaceId,
    appointmentId: payment.appointmentId,
  })
  if (invoice) {
    invoice.paymentStatus = payment.paymentStatus
    if (payment.paymentStatus === 'paid') {
      invoice.amountPaid = invoice.totalAmount
      invoice.balanceDue = 0
      invoice.status = 'paid'
    }
    await invoice.save()
  }

  const safe = payment.toSafePayment()
  if (input.paymentStatus === 'paid' || input.paymentStatus === 'failed') {
    const type = input.paymentStatus === 'paid' ? 'payment_received' : 'payment_failed'
    void dispatchNotification({
      recipientId: String(payment.customerId),
      workspaceId: String(workspaceId),
      type,
      title: input.paymentStatus === 'paid' ? 'Payment Confirmed' : 'Payment Failed',
      message: `Payment ${payment.transactionId} for ${payment.appointmentSnapshot.serviceName} is now ${input.paymentStatus}.`,
      relatedEntityId: safe.id,
      relatedEntityType: 'payment',
    }).catch(() => {})
  }

  return safe
}

export async function listInvoices(
  ownerId: string,
  query: { search?: string; status?: string; page: number; limit: number },
) {
  const workspaceId = new mongoose.Types.ObjectId(ownerId)
  const filter: Record<string, unknown> = { workspaceId }

  if (query.status && query.status !== 'all') {
    filter.status = query.status
  }

  if (query.search && query.search.trim().length > 0) {
    const pattern = new RegExp(escapeRegExp(query.search.trim()), 'i')
    filter.$or = [
      { invoiceNumber: pattern },
      { 'customerSnapshot.fullName': pattern },
      { 'customerSnapshot.email': pattern },
    ]
  }

  const page = Math.max(1, query.page)
  const limit = Math.min(50, Math.max(1, query.limit))
  const skip = (page - 1) * limit

  const [docs, totalItems] = await Promise.all([
    Invoice.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Invoice.countDocuments(filter),
  ])

  const totalPages = Math.max(1, Math.ceil(totalItems / limit))
  return {
    invoices: docs.map((d) => d.toSafeInvoice()),
    pagination: {
      page: Math.min(page, totalPages),
      limit,
      totalItems,
      totalPages,
    },
  }
}

export async function getInvoiceById(
  ownerId: string,
  invoiceId: string,
): Promise<SafeInvoice> {
  if (!mongoose.isValidObjectId(invoiceId)) {
    throw new AppError('Invalid invoice identifier.', 400)
  }

  const invoice = await Invoice.findOne({
    _id: invoiceId,
    workspaceId: new mongoose.Types.ObjectId(ownerId),
  })

  if (!invoice) {
    throw new AppError('Invoice not found.', 404)
  }

  return invoice.toSafeInvoice()
}

export async function createInvoiceForAppointment(
  ownerId: string,
  input: CreateInvoiceInput,
): Promise<SafeInvoice> {
  if (!mongoose.isValidObjectId(input.appointmentId)) {
    throw new AppError('Invalid appointment identifier.', 400)
  }

  const workspaceId = new mongoose.Types.ObjectId(ownerId)
  const payment = await Payment.findOne({
    workspaceId,
    appointmentId: new mongoose.Types.ObjectId(input.appointmentId),
    paymentStatus: { $in: ['pending', 'paid'] },
  })

  return ensureInvoiceForAppointment({
    ownerId,
    appointmentId: input.appointmentId,
    discount: input.discount,
    ...(payment
      ? {
          payment: {
            id: payment._id,
            paymentMethod: payment.paymentMethod,
            paymentStatus: payment.paymentStatus,
            amount: payment.amount,
          },
        }
      : {}),
  })
}
