export const PAYMENT_METHODS = [
  'cash',
  'upi_manual',
  'bank_transfer',
  'other',
] as const

export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

export const PAYMENT_STATUSES = [
  'pending',
  'paid',
  'failed',
  'refunded',
  'partially_refunded',
] as const

export type PaymentRecordStatus = (typeof PAYMENT_STATUSES)[number]

export const INVOICE_STATUSES = [
  'draft',
  'issued',
  'paid',
  'partially_paid',
  'overdue',
  'cancelled',
] as const

export type InvoiceStatus = (typeof INVOICE_STATUSES)[number]

export interface SafePayment {
  id: string
  workspaceId: string
  businessOwnerId: string
  appointmentId: string
  customerId: string
  amount: number
  currency: string
  paymentMethod: PaymentMethod
  paymentStatus: PaymentRecordStatus
  transactionId: string
  transactionReference?: string
  paidAt?: string
  refundAmount: number
  refundReason?: string
  customerSnapshot: {
    fullName: string
    email: string
    phone: string
  }
  appointmentSnapshot: {
    serviceName: string
    appointmentDate: string
    startTime: string
  }
  notes: string
  createdAt: string
  updatedAt: string
}

export interface InvoiceLineItem {
  description: string
  appointmentDate: string
  startTime: string
  quantity: number
  unitPrice: number
  total: number
}

export interface SafeInvoice {
  id: string
  workspaceId: string
  businessOwnerId: string
  appointmentId: string
  paymentId?: string
  customerId: string
  invoiceNumber: string
  status: InvoiceStatus
  issuedAt: string
  dueDate: string
  businessSnapshot: {
    businessName: string
    businessType: string
    location: string
    email: string
    phone: string
  }
  customerSnapshot: {
    fullName: string
    email: string
    phone: string
  }
  lineItems: InvoiceLineItem[]
  subtotal: number
  discount: number
  taxAmount: number
  taxLabel?: string
  totalAmount: number
  amountPaid: number
  balanceDue: number
  currency: string
  paymentMethod?: PaymentMethod
  paymentStatus: PaymentRecordStatus | 'unpaid'
  createdAt: string
  updatedAt: string
}
