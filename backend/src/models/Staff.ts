import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose'
import {
  DAYS_OF_WEEK,
  INVITATION_STATUSES,
  STAFF_STATUSES,
  type AssignedServiceSummary,
  type DayWorkingHours,
  type InvitationStatus,
  type SafeStaff,
  type StaffStatus,
} from '../types/staff.js'

export function buildDefaultWorkingHours(): DayWorkingHours[] {
  return DAYS_OF_WEEK.map((day) => {
    const isWeekend = day === 'saturday' || day === 'sunday'
    return {
      day,
      isAvailable: !isWeekend,
      intervals: isWeekend ? [] : [{ startTime: '09:00', endTime: '17:00' }],
      breaks: isWeekend ? [] : [{ startTime: '13:00', endTime: '14:00' }],
    }
  })
}

const timeIntervalSchema = new Schema(
  {
    startTime: { type: String, required: true, trim: true },
    endTime: { type: String, required: true, trim: true },
  },
  { _id: false },
)

const dayWorkingHoursSchema = new Schema<DayWorkingHours>(
  {
    day: {
      type: String,
      enum: DAYS_OF_WEEK,
      required: true,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    intervals: {
      type: [timeIntervalSchema],
      default: [],
    },
    breaks: {
      type: [timeIntervalSchema],
      default: [],
    },
  },
  { _id: false },
)

export interface IStaff {
  businessOwnerId: Types.ObjectId
  workspaceId: Types.ObjectId
  fullName: string
  email: string
  phone: string
  profileImage: string
  jobTitle: string
  description: string
  assignedServices: Types.ObjectId[]
  workingHours: DayWorkingHours[]
  status: StaffStatus
  invitationStatus: InvitationStatus
  invitationTokenHash?: string
  invitationExpiresAt?: Date
  invitationSentAt?: Date
  invitationAcceptedAt?: Date
  isArchived: boolean
  archivedAt?: Date
  createdAt: Date
  updatedAt: Date
}

export interface IStaffDocument extends IStaff, Document {
  toSafeStaff(): SafeStaff
}

const staffSchema = new Schema<IStaffDocument>(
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
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 25,
      default: '',
    },
    profileImage: {
      type: String,
      trim: true,
      maxlength: 2048,
      default: '',
    },
    jobTitle: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    assignedServices: {
      type: [{ type: Schema.Types.ObjectId, ref: 'Service' }],
      default: [],
    },
    workingHours: {
      type: [dayWorkingHoursSchema],
      default: buildDefaultWorkingHours,
    },
    status: {
      type: String,
      enum: STAFF_STATUSES,
      default: 'active',
      index: true,
    },
    invitationStatus: {
      type: String,
      enum: INVITATION_STATUSES,
      default: 'not_sent',
    },
    invitationTokenHash: {
      type: String,
      select: false,
    },
    invitationExpiresAt: {
      type: Date,
      select: false,
    },
    invitationSentAt: {
      type: Date,
    },
    invitationAcceptedAt: {
      type: Date,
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

staffSchema.index({ workspaceId: 1, isArchived: 1, status: 1, createdAt: -1 })
staffSchema.index(
  { workspaceId: 1, email: 1 },
  { unique: true, partialFilterExpression: { isArchived: false } },
)

staffSchema.methods.toSafeStaff = function toSafeStaff(
  this: IStaffDocument,
): SafeStaff {
  const mappedServices: AssignedServiceSummary[] = (
    this.assignedServices as unknown[]
  ).map((entry) => {
    if (
      typeof entry === 'object' &&
      entry !== null &&
      'name' in entry
    ) {
      const populated = entry as {
        _id: Types.ObjectId
        name: string
        category: string
        duration: number
        status: string
      }
      return {
        id: String(populated._id),
        name: populated.name,
        category: populated.category,
        duration: populated.duration,
        status: populated.status,
      }
    }
    return {
      id: String(entry),
      name: 'Service',
      category: '',
      duration: 0,
      status: 'active',
    }
  })

  return {
    id: String(this._id),
    businessOwnerId: String(this.businessOwnerId),
    workspaceId: String(this.workspaceId),
    fullName: this.fullName,
    email: this.email,
    phone: this.phone,
    profileImage: this.profileImage,
    jobTitle: this.jobTitle,
    description: this.description,
    assignedServices: mappedServices,
    workingHours: this.workingHours.map((d) => ({
      day: d.day,
      isAvailable: d.isAvailable,
      intervals: d.intervals.map((i) => ({
        startTime: i.startTime,
        endTime: i.endTime,
      })),
      breaks: d.breaks.map((b) => ({
        startTime: b.startTime,
        endTime: b.endTime,
      })),
    })),
    status: this.status,
    invitationStatus: this.invitationStatus,
    ...(this.invitationSentAt
      ? { invitationSentAt: this.invitationSentAt.toISOString() }
      : {}),
    ...(this.invitationAcceptedAt
      ? { invitationAcceptedAt: this.invitationAcceptedAt.toISOString() }
      : {}),
    isArchived: this.isArchived,
    createdAt: this.createdAt.toISOString(),
    updatedAt: this.updatedAt.toISOString(),
  }
}

export const Staff: Model<IStaffDocument> =
  mongoose.models.Staff ?? mongoose.model<IStaffDocument>('Staff', staffSchema)
