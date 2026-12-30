import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose'
import {
  SERVICE_CURRENCIES,
  SERVICE_STATUSES,
  type SafeService,
  type ServiceCurrency,
  type ServiceStatus,
} from '../types/service.js'

export interface IService {
  businessOwnerId: Types.ObjectId
  workspaceId: Types.ObjectId
  name: string
  category: string
  description: string
  image: string
  duration: number
  price: number
  currency: ServiceCurrency
  bufferBefore: number
  bufferAfter: number
  advanceBookingDays: number
  minimumAdvanceHours: number
  status: ServiceStatus
  isArchived: boolean
  archivedAt?: Date
  createdAt: Date
  updatedAt: Date
}

export interface IServiceDocument extends IService, Document {
  toSafeService(): SafeService
}

const serviceSchema = new Schema<IServiceDocument>(
  {
    businessOwnerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
      default: 'General',
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    image: {
      type: String,
      trim: true,
      maxlength: 2048,
      default: '',
    },
    duration: {
      type: Number,
      required: true,
      min: 5,
      max: 1440,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
      max: 10000000,
    },
    currency: {
      type: String,
      enum: SERVICE_CURRENCIES,
      default: 'INR',
    },
    bufferBefore: {
      type: Number,
      min: 0,
      max: 240,
      default: 0,
    },
    bufferAfter: {
      type: Number,
      min: 0,
      max: 240,
      default: 0,
    },
    advanceBookingDays: {
      type: Number,
      min: 1,
      max: 365,
      default: 30,
    },
    minimumAdvanceHours: {
      type: Number,
      min: 0,
      max: 720,
      default: 2,
    },
    status: {
      type: String,
      enum: SERVICE_STATUSES,
      default: 'active',
      index: true,
    },
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
    archivedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  },
)

serviceSchema.index({ workspaceId: 1, isArchived: 1, status: 1, createdAt: -1 })

serviceSchema.methods.toSafeService = function toSafeService(
  this: IServiceDocument,
): SafeService {
  return {
    id: String(this._id),
    businessOwnerId: String(this.businessOwnerId),
    workspaceId: String(this.workspaceId),
    name: this.name,
    category: this.category,
    description: this.description,
    image: this.image,
    duration: this.duration,
    price: this.price,
    currency: this.currency,
    bufferBefore: this.bufferBefore,
    bufferAfter: this.bufferAfter,
    advanceBookingDays: this.advanceBookingDays,
    minimumAdvanceHours: this.minimumAdvanceHours,
    status: this.status,
    isArchived: this.isArchived,
    createdAt: this.createdAt.toISOString(),
    updatedAt: this.updatedAt.toISOString(),
  }
}

export const Service: Model<IServiceDocument> =
  mongoose.models.Service ??
  mongoose.model<IServiceDocument>('Service', serviceSchema)
