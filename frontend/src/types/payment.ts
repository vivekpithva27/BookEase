export type PaymentMethod =
  | 'cash'
  | 'upi_manual'
  | 'bank_transfer'
  | 'other'

export type PaymentRecordStatus =
  | 'pending'
  | 'paid'
  | 'failed'
  | 'refunded'
  | 'partially_refunded'

export type InvoiceStatus =
  | 'draft'
  | 'issued'
  | 'paid'
  | 'partially_paid'
  | 'overdue'
  | 'cancelled'

export interface PaymentRecord {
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

export interface PaymentStats {
  totalRevenue: number
  paidAmount: number
  pendingPayments: number
  refundedAmount: number
  currency: string
}

export interface InvoiceRecord {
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
  lineItems: Array<{
    description: string
    appointmentDate: string
    startTime: string
    quantity: number
    unitPrice: number
    total: number
  }>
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

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'Cash',
  upi_manual: 'UPI (Manual)',
  bank_transfer: 'Bank Transfer',
  other: 'Other',
}

export const PAYMENT_STATUS_META: Record<
  PaymentRecordStatus,
  { label: string; variant: 'warning' | 'success' | 'danger' | 'neutral' }
> = {
  pending: { label: 'Pending', variant: 'warning' },
  paid: { label: 'Paid', variant: 'success' },
  failed: { label: 'Failed', variant: 'danger' },
  refunded: { label: 'Refunded', variant: 'neutral' },
  partially_refunded: { label: 'Partially Refunded', variant: 'warning' },
}
