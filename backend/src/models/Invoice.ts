import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose'
import {
  INVOICE_STATUSES,
  PAYMENT_METHODS,
  type InvoiceLineItem,
  type InvoiceStatus,
  type PaymentMethod,
  type PaymentRecordStatus,
  type SafeInvoice,
} from '../types/payment.js'

export interface IInvoice {
  workspaceId: Types.ObjectId
  businessOwnerId: Types.ObjectId
  appointmentId: Types.ObjectId
  paymentId?: Types.ObjectId
  customerId: Types.ObjectId
  invoiceNumber: string
  status: InvoiceStatus
  issuedAt: Date
  dueDate: Date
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
  createdAt: Date
  updatedAt: Date
}

export interface IInvoiceDocument extends IInvoice, Document {
  toSafeInvoice(): SafeInvoice
}

const invoiceSchema = new Schema<IInvoiceDocument>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    businessOwnerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    appointmentId: {
      type: Schema.Types.ObjectId,
      ref: 'Appointment',
      required: true,
      index: true,
    },
    paymentId: {
      type: Schema.Types.ObjectId,
      ref: 'Payment',
    },
    customerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    invoiceNumber: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: INVOICE_STATUSES,
      default: 'issued',
      index: true,
    },
    issuedAt: {
      type: Date,
      required: true,
    },
    dueDate: {
      type: Date,
      required: true,
    },
    businessSnapshot: {
      businessName: { type: String, required: true },
      businessType: { type: String, default: '' },
      location: { type: String, default: '' },
      email: { type: String, default: '' },
      phone: { type: String, default: '' },
    },
    customerSnapshot: {
      fullName: { type: String, required: true },
      email: { type: String, required: true },
      phone: { type: String, default: '' },
    },
    lineItems: [
      {
        description: { type: String, required: true },
        appointmentDate: { type: String, required: true },
        startTime: { type: String, required: true },
        quantity: { type: Number, required: true, min: 1 },
        unitPrice: { type: Number, required: true, min: 0 },
        total: { type: Number, required: true, min: 0 },
      },
    ],
    subtotal: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    taxAmount: { type: Number, default: 0, min: 0 },
    taxLabel: { type: String, trim: true },
    totalAmount: { type: Number, required: true, min: 0 },
    amountPaid: { type: Number, default: 0, min: 0 },
    balanceDue: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR' },
    paymentMethod: { type: String, enum: PAYMENT_METHODS },
    paymentStatus: { type: String, default: 'unpaid' },
  },
  { timestamps: true },
)

invoiceSchema.index({ workspaceId: 1, invoiceNumber: 1 }, { unique: true })
invoiceSchema.index({ workspaceId: 1, appointmentId: 1 }, { unique: true })

invoiceSchema.methods.toSafeInvoice = function toSafeInvoice(
  this: IInvoiceDocument,
): SafeInvoice {
  return {
    id: String(this._id),
    workspaceId: String(this.workspaceId),
    businessOwnerId: String(this.businessOwnerId),
    appointmentId: String(this.appointmentId),
    ...(this.paymentId ? { paymentId: String(this.paymentId) } : {}),
    customerId: String(this.customerId),
    invoiceNumber: this.invoiceNumber,
    status: this.status,
    issuedAt: this.issuedAt.toISOString(),
    dueDate: this.dueDate.toISOString(),
    businessSnapshot: {
      businessName: this.businessSnapshot.businessName,
      businessType: this.businessSnapshot.businessType,
      location: this.businessSnapshot.location,
      email: this.businessSnapshot.email,
      phone: this.businessSnapshot.phone,
    },
    customerSnapshot: {
      fullName: this.customerSnapshot.fullName,
      email: this.customerSnapshot.email,
      phone: this.customerSnapshot.phone,
    },
    lineItems: this.lineItems.map((item) => ({
      description: item.description,
      appointmentDate: item.appointmentDate,
      startTime: item.startTime,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      total: item.total,
    })),
    subtotal: this.subtotal,
    discount: this.discount,
    taxAmount: this.taxAmount,
    ...(this.taxLabel ? { taxLabel: this.taxLabel } : {}),
    totalAmount: this.totalAmount,
    amountPaid: this.amountPaid,
    balanceDue: this.balanceDue,
    currency: this.currency,
    ...(this.paymentMethod ? { paymentMethod: this.paymentMethod } : {}),
    paymentStatus: this.paymentStatus,
    createdAt: this.createdAt.toISOString(),
    updatedAt: this.updatedAt.toISOString(),
  }
}

export const Invoice: Model<IInvoiceDocument> =
  mongoose.models.Invoice ??
  mongoose.model<IInvoiceDocument>('Invoice', invoiceSchema)
