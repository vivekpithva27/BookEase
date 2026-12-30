import type { Request, Response } from 'express'
import {
  createInvoiceForAppointment,
  getInvoiceById,
  getPaymentById,
  listInvoices,
  listPayments,
  recordOfflinePayment,
  updatePaymentStatus,
} from '../services/payment.service.js'
import { buildInvoicePdfBuffer } from '../utils/invoicePdf.js'
import type {
  CreateInvoiceInput,
  RecordOfflinePaymentInput,
  UpdatePaymentStatusInput,
} from '../validators/payment.validator.js'

export async function listPaymentsHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const page = Number.parseInt(String(req.query.page ?? '1'), 10) || 1
  const limit = Number.parseInt(String(req.query.limit ?? '10'), 10) || 10
  const search = typeof req.query.search === 'string' ? req.query.search : undefined
  const status = typeof req.query.status === 'string' ? req.query.status : undefined
  const method = typeof req.query.method === 'string' ? req.query.method : undefined
  const startDate =
    typeof req.query.startDate === 'string' ? req.query.startDate : undefined
  const endDate =
    typeof req.query.endDate === 'string' ? req.query.endDate : undefined

  const result = await listPayments(req.user!.id, {
    search,
    status,
    method,
    startDate,
    endDate,
    page,
    limit,
  })

  res.status(200).json({
    success: true,
    message: 'Payments retrieved successfully.',
    data: result,
  })
}

export async function getPaymentByIdHandler(
  req: Request<{ id: string }>,
  res: Response,
): Promise<void> {
  const payment = await getPaymentById(req.user!.id, req.params.id)

  res.status(200).json({
    success: true,
    message: 'Payment retrieved successfully.',
    data: { payment },
  })
}

export async function recordOfflinePaymentHandler(
  req: Request<unknown, unknown, RecordOfflinePaymentInput>,
  res: Response,
): Promise<void> {
  const result = await recordOfflinePayment(req.user!.id, req.body)

  res.status(201).json({
    success: true,
    message: 'Offline payment recorded and invoice updated.',
    data: result,
  })
}

export async function updatePaymentStatusHandler(
  req: Request<{ id: string }, unknown, UpdatePaymentStatusInput>,
  res: Response,
): Promise<void> {
  const payment = await updatePaymentStatus(req.user!.id, req.params.id, req.body)

  res.status(200).json({
    success: true,
    message: `Payment status updated to ${payment.paymentStatus}.`,
    data: { payment },
  })
}

export async function listInvoicesHandler(
  req: Request,
  res: Response,
): Promise<void> {
  const page = Number.parseInt(String(req.query.page ?? '1'), 10) || 1
  const limit = Number.parseInt(String(req.query.limit ?? '10'), 10) || 10
  const search = typeof req.query.search === 'string' ? req.query.search : undefined
  const status = typeof req.query.status === 'string' ? req.query.status : undefined

  const result = await listInvoices(req.user!.id, {
    search,
    status,
    page,
    limit,
  })

  res.status(200).json({
    success: true,
    message: 'Invoices retrieved successfully.',
    data: result,
  })
}

export async function getInvoiceByIdHandler(
  req: Request<{ id: string }>,
  res: Response,
): Promise<void> {
  const invoice = await getInvoiceById(req.user!.id, req.params.id)

  res.status(200).json({
    success: true,
    message: 'Invoice retrieved successfully.',
    data: { invoice },
  })
}

export async function createInvoiceHandler(
  req: Request<unknown, unknown, CreateInvoiceInput>,
  res: Response,
): Promise<void> {
  const invoice = await createInvoiceForAppointment(req.user!.id, req.body)

  res.status(201).json({
    success: true,
    message: 'Invoice generated successfully.',
    data: { invoice },
  })
}

export async function downloadInvoicePdfHandler(
  req: Request<{ id: string }>,
  res: Response,
): Promise<void> {
  const invoice = await getInvoiceById(req.user!.id, req.params.id)
  const pdfBuffer = await buildInvoicePdfBuffer(invoice)

  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${invoice.invoiceNumber}.pdf"`,
  )
  res.status(200).send(pdfBuffer)
}
