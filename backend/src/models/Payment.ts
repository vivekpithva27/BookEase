import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose'
import {
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  type PaymentMethod,
  type PaymentRecordStatus,
  type SafePayment,
} from '../types/payment.js'

export interface IPayment {
  workspaceId: Types.ObjectId
  businessOwnerId: Types.ObjectId
  appointmentId: Types.ObjectId
  customerId: Types.ObjectId
  amount: number
  currency: string
  paymentMethod: PaymentMethod
  paymentStatus: PaymentRecordStatus
  transactionId: string
  transactionReference?: string
  paidAt?: Date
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
  createdAt: Date
  updatedAt: Date
}

export interface IPaymentDocument extends IPayment, Document {
  toSafePayment(): SafePayment
}

const paymentSchema = new Schema<IPaymentDocument>(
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
    customerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'pending',
      index: true,
    },
    transactionId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    transactionReference: {
      type: String,
      trim: true,
    },
    paidAt: {
      type: Date,
    },
    refundAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    refundReason: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    customerSnapshot: {
      fullName: { type: String, required: true },
      email: { type: String, required: true },
      phone: { type: String, default: '' },
    },
    appointmentSnapshot: {
      serviceName: { type: String, required: true },
      appointmentDate: { type: String, required: true },
      startTime: { type: String, required: true },
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  { timestamps: true },
)

// Prevent duplicate non-failed payments for the same appointment
paymentSchema.index(
  { workspaceId: 1, appointmentId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      paymentStatus: { $in: ['pending', 'paid', 'refunded', 'partially_refunded'] },
    },
  },
)

paymentSchema.methods.toSafePayment = function toSafePayment(
  this: IPaymentDocument,
): SafePayment {
  return {
    id: String(this._id),
    workspaceId: String(this.workspaceId),
    businessOwnerId: String(this.businessOwnerId),
    appointmentId: String(this.appointmentId),
    customerId: String(this.customerId),
    amount: this.amount,
    currency: this.currency,
    paymentMethod: this.paymentMethod,
    paymentStatus: this.paymentStatus,
    transactionId: this.transactionId,
    ...(this.transactionReference ? { transactionReference: this.transactionReference } : {}),
    ...(this.paidAt ? { paidAt: this.paidAt.toISOString() } : {}),
    refundAmount: this.refundAmount,
    ...(this.refundReason ? { refundReason: this.refundReason } : {}),
    customerSnapshot: {
      fullName: this.customerSnapshot.fullName,
      email: this.customerSnapshot.email,
      phone: this.customerSnapshot.phone,
    },
    appointmentSnapshot: {
      serviceName: this.appointmentSnapshot.serviceName,
      appointmentDate: this.appointmentSnapshot.appointmentDate,
      startTime: this.appointmentSnapshot.startTime,
    },
    notes: this.notes,
    createdAt: this.createdAt.toISOString(),
    updatedAt: this.updatedAt.toISOString(),
  }
}

export const Payment: Model<IPaymentDocument> =
  mongoose.models.Payment ??
  mongoose.model<IPaymentDocument>('Payment', paymentSchema)
