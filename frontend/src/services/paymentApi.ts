import { env } from '../config/env.ts'
import type { ApiResponse } from '../types/api.ts'
import type {
  InvoiceRecord,
  PaymentMethod,
  PaymentRecord,
  PaymentRecordStatus,
  PaymentStats,
} from '../types/payment.ts'
import { apiRequest } from './api.ts'

export function listPayments(params?: {
  search?: string
  status?: string
  method?: string
  startDate?: string
  endDate?: string
  page?: number
  limit?: number
}): Promise<
  ApiResponse<{
    payments: PaymentRecord[]
    pagination: {
      page: number
      limit: number
      totalItems: number
      totalPages: number
    }
    stats: PaymentStats
  }>
> {
  const query = new URLSearchParams()
  if (params?.search?.trim()) query.set('search', params.search.trim())
  if (params?.status && params.status !== 'all') query.set('status', params.status)
  if (params?.method && params.method !== 'all') query.set('method', params.method)
  if (params?.startDate) query.set('startDate', params.startDate)
  if (params?.endDate) query.set('endDate', params.endDate)
  if (params?.page) query.set('page', String(params.page))
  if (params?.limit) query.set('limit', String(params.limit))
  const qs = query.toString()
  return apiRequest(`/payments${qs ? `?${qs}` : ''}`)
}

export function recordOfflinePayment(payload: {
  appointmentId: string
  paymentMethod: PaymentMethod
  paymentStatus: 'paid' | 'pending'
  transactionReference?: string
  notes?: string
}): Promise<
  ApiResponse<{ payment: PaymentRecord; invoice: InvoiceRecord }>
> {
  return apiRequest('/payments/offline', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updatePaymentStatus(
  id: string,
  payload: {
    paymentStatus: PaymentRecordStatus
    paymentMethod?: PaymentMethod
    transactionReference?: string
    notes?: string
  },
): Promise<ApiResponse<{ payment: PaymentRecord }>> {
  return apiRequest(`/payments/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function listInvoices(params?: {
  search?: string
  status?: string
  page?: number
  limit?: number
}): Promise<
  ApiResponse<{
    invoices: InvoiceRecord[]
    pagination: {
      page: number
      limit: number
      totalItems: number
      totalPages: number
    }
  }>
> {
  const query = new URLSearchParams()
  if (params?.search?.trim()) query.set('search', params.search.trim())
  if (params?.status && params.status !== 'all') query.set('status', params.status)
  if (params?.page) query.set('page', String(params.page))
  if (params?.limit) query.set('limit', String(params.limit))
  const qs = query.toString()
  return apiRequest(`/invoices${qs ? `?${qs}` : ''}`)
}

export function createInvoice(payload: {
  appointmentId: string
  discount?: number
}): Promise<ApiResponse<{ invoice: InvoiceRecord }>> {
  return apiRequest('/invoices', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function getInvoicePdfUrl(id: string): string {
  return `${env.apiBaseUrl}/invoices/${encodeURIComponent(id)}/pdf`
}
