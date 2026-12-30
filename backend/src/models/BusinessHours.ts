import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose'
import type {
  BusinessDayHours,
  SafeBusinessHours,
  SpecialWorkingHours,
} from '../types/calendar.js'
import { DAYS_OF_WEEK } from '../types/staff.js'

export function buildDefaultBusinessHours(): BusinessDayHours[] {
  return DAYS_OF_WEEK.map((day) => ({
    day,
    isClosed: day === 'sunday',
    openTime: day === 'saturday' ? '10:00' : '09:00',
    closeTime: day === 'saturday' ? '16:00' : '18:00',
    breaks: [],
  }))
}

const timeIntervalSchema = new Schema(
  {
    startTime: { type: String, required: true, trim: true },
    endTime: { type: String, required: true, trim: true },
  },
  { _id: false },
)

const businessDayHoursSchema = new Schema<BusinessDayHours>(
  {
    day: { type: String, enum: DAYS_OF_WEEK, required: true },
    isClosed: { type: Boolean, default: false },
    openTime: { type: String, default: '09:00' },
    closeTime: { type: String, default: '18:00' },
    breaks: { type: [timeIntervalSchema], default: [] },
  },
  { _id: false },
)

const specialHoursSchema = new Schema<SpecialWorkingHours>(
  {
    date: { type: String, required: true, trim: true },
    isClosed: { type: Boolean, default: false },
    openTime: { type: String, default: '09:00' },
    closeTime: { type: String, default: '18:00' },
    breaks: { type: [timeIntervalSchema], default: [] },
    note: { type: String, trim: true, maxlength: 200, default: '' },
  },
  { _id: false },
)

export interface IBusinessHours {
  workspaceId: Types.ObjectId
  businessOwnerId: Types.ObjectId
  timezone: string
  weeklyHours: BusinessDayHours[]
  specialHours: SpecialWorkingHours[]
  createdAt: Date
  updatedAt: Date
}

export interface IBusinessHoursDocument extends IBusinessHours, Document {
  toSafeBusinessHours(): SafeBusinessHours
}

const businessHoursSchema = new Schema<IBusinessHoursDocument>(
  {
    workspaceId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    businessOwnerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    timezone: {
      type: String,
      default: 'Asia/Kolkata',
    },
    weeklyHours: {
      type: [businessDayHoursSchema],
      default: buildDefaultBusinessHours,
    },
    specialHours: {
      type: [specialHoursSchema],
      default: [],
    },
  },
  { timestamps: true },
)

businessHoursSchema.methods.toSafeBusinessHours = function toSafeBusinessHours(
  this: IBusinessHoursDocument,
): SafeBusinessHours {
  return {
    id: String(this._id),
    workspaceId: String(this.workspaceId),
    businessOwnerId: String(this.businessOwnerId),
    timezone: this.timezone,
    weeklyHours: this.weeklyHours.map((d) => ({
      day: d.day,
      isClosed: d.isClosed,
      openTime: d.openTime,
      closeTime: d.closeTime,
      breaks: d.breaks.map((b) => ({ startTime: b.startTime, endTime: b.endTime })),
    })),
    specialHours: this.specialHours.map((s) => ({
      date: s.date,
      isClosed: s.isClosed,
      openTime: s.openTime,
      closeTime: s.closeTime,
      breaks: s.breaks.map((b) => ({ startTime: b.startTime, endTime: b.endTime })),
      note: s.note,
    })),
    updatedAt: this.updatedAt.toISOString(),
  }
}

export const BusinessHours: Model<IBusinessHoursDocument> =
  mongoose.models.BusinessHours ??
  mongoose.model<IBusinessHoursDocument>('BusinessHours', businessHoursSchema)
