import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose'
import {
  APPOINTMENT_STATUSES,
  PAYMENT_STATUSES,
  type AppointmentStatus,
  type BusinessSnapshot,
  type CustomerDetailsSnapshot,
  type PaymentStatus,
  type PriceSnapshot,
  type SafeAppointment,
  type ServiceSnapshot,
  type StaffSnapshot,
} from '../types/appointment.js'

export interface IAppointment {
  workspaceId: Types.ObjectId
  businessOwnerId: Types.ObjectId
  customerId: Types.ObjectId
  businessId: Types.ObjectId
  serviceId: Types.ObjectId
  staffId: Types.ObjectId
  appointmentDate: string
  startTime: string
  endTime: string
  effectiveStartMinutes: number
  effectiveEndMinutes: number
  timezone: string
  serviceSnapshot: ServiceSnapshot
  staffSnapshot: StaffSnapshot
  businessSnapshot: BusinessSnapshot
  priceSnapshot: PriceSnapshot
  customerDetails: CustomerDetailsSnapshot
  notes: string
  status: AppointmentStatus
  paymentStatus: PaymentStatus
  cancellationReason?: string
  cancelledAt?: Date
  rescheduledAt?: Date
  createdAt: Date
  updatedAt: Date
}

export interface IAppointmentDocument extends IAppointment, Document {
  toSafeAppointment(): SafeAppointment
}

const appointmentSchema = new Schema<IAppointmentDocument>(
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
      index: true,
    },
    customerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    businessId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    serviceId: {
      type: Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
      index: true,
    },
    staffId: {
      type: Schema.Types.ObjectId,
      ref: 'Staff',
      required: true,
      index: true,
    },
    appointmentDate: {
      type: String,
      required: true,
      index: true,
    },
    startTime: {
      type: String,
      required: true,
    },
    endTime: {
      type: String,
      required: true,
    },
    effectiveStartMinutes: {
      type: Number,
      required: true,
    },
    effectiveEndMinutes: {
      type: Number,
      required: true,
    },
    timezone: {
      type: String,
      required: true,
      default: 'Asia/Kolkata',
    },
    serviceSnapshot: {
      name: { type: String, required: true },
      category: { type: String, default: '' },
      description: { type: String, default: '' },
      duration: { type: Number, required: true },
      bufferBefore: { type: Number, default: 0 },
      bufferAfter: { type: Number, default: 0 },
    },
    staffSnapshot: {
      fullName: { type: String, required: true },
      jobTitle: { type: String, default: '' },
      email: { type: String, default: '' },
    },
    businessSnapshot: {
      businessName: { type: String, required: true },
      businessType: { type: String, default: '' },
      location: { type: String, default: '' },
    },
    priceSnapshot: {
      amount: { type: Number, required: true },
      currency: { type: String, default: 'INR' },
    },
    customerDetails: {
      fullName: { type: String, required: true, trim: true },
      email: { type: String, required: true, trim: true, lowercase: true },
      phone: { type: String, required: true, trim: true },
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    status: {
      type: String,
      enum: APPOINTMENT_STATUSES,
      default: 'pending',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'unpaid',
    },
    cancellationReason: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    cancelledAt: {
      type: Date,
    },
    rescheduledAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  },
)

appointmentSchema.index({ staffId: 1, appointmentDate: 1, status: 1 })
appointmentSchema.index({ workspaceId: 1, appointmentDate: 1, status: 1 })
appointmentSchema.index({ customerId: 1, appointmentDate: -1, startTime: -1 })

appointmentSchema.methods.toSafeAppointment = function toSafeAppointment(
  this: IAppointmentDocument,
): SafeAppointment {
  return {
    id: String(this._id),
    workspaceId: String(this.workspaceId),
    businessOwnerId: String(this.businessOwnerId),
    customerId: String(this.customerId),
    businessId: String(this.businessId),
    serviceId: String(this.serviceId),
    staffId: String(this.staffId),
    appointmentDate: this.appointmentDate,
    startTime: this.startTime,
    endTime: this.endTime,
    timezone: this.timezone,
    serviceSnapshot: {
      name: this.serviceSnapshot.name,
      category: this.serviceSnapshot.category,
      description: this.serviceSnapshot.description,
      duration: this.serviceSnapshot.duration,
      bufferBefore: this.serviceSnapshot.bufferBefore,
      bufferAfter: this.serviceSnapshot.bufferAfter,
    },
    staffSnapshot: {
      fullName: this.staffSnapshot.fullName,
      jobTitle: this.staffSnapshot.jobTitle,
      email: this.staffSnapshot.email,
    },
    businessSnapshot: {
      businessName: this.businessSnapshot.businessName,
      businessType: this.businessSnapshot.businessType,
      location: this.businessSnapshot.location,
    },
    priceSnapshot: {
      amount: this.priceSnapshot.amount,
      currency: this.priceSnapshot.currency,
    },
    customerDetails: {
      fullName: this.customerDetails.fullName,
      email: this.customerDetails.email,
      phone: this.customerDetails.phone,
    },
    notes: this.notes,
    status: this.status,
    paymentStatus: this.paymentStatus,
    ...(this.cancellationReason ? { cancellationReason: this.cancellationReason } : {}),
    ...(this.cancelledAt ? { cancelledAt: this.cancelledAt.toISOString() } : {}),
    ...(this.rescheduledAt ? { rescheduledAt: this.rescheduledAt.toISOString() } : {}),
    createdAt: this.createdAt.toISOString(),
    updatedAt: this.updatedAt.toISOString(),
  }
}

export const Appointment: Model<IAppointmentDocument> =
  mongoose.models.Appointment ??
  mongoose.model<IAppointmentDocument>('Appointment', appointmentSchema)
