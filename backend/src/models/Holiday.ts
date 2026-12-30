import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose'
import type { SafeHoliday } from '../types/calendar.js'

export interface IHoliday {
    workspaceId: Types.ObjectId
    businessOwnerId: Types.ObjectId
    title: string
    date: string
    isFullDay: boolean
    startTime: string
    endTime: string
    description: string
    createdAt: Date
    updatedAt: Date
}

export interface IHolidayDocument extends IHoliday, Document {
    toSafeHoliday(): SafeHoliday
}

const holidaySchema = new Schema<IHolidayDocument>(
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
        title: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 120,
        },
        date: {
            type: String,
            required: true,
            trim: true,
            index: true,
        },
        isFullDay: {
            type: Boolean,
            default: true,
        },
        startTime: {
            type: String,
            default: '00:00',
        },
        endTime: {
            type: String,
            default: '23:59',
        },
        description: {
            type: String,
            trim: true,
            maxlength: 300,
            default: '',
        },
    },
    { timestamps: true },
)

holidaySchema.index({ workspaceId: 1, date: 1 })

holidaySchema.methods.toSafeHoliday = function toSafeHoliday(
    this: IHolidayDocument,
): SafeHoliday {
    return {
        id: String(this._id),
        workspaceId: String(this.workspaceId),
        businessOwnerId: String(this.businessOwnerId),
        title: this.title,
        date: this.date,
        isFullDay: this.isFullDay,
        startTime: this.startTime,
        endTime: this.endTime,
        description: this.description,
        createdAt: this.createdAt.toISOString(),
    }
}

export const Holiday: Model<IHolidayDocument> =
    mongoose.models.Holiday ??
    mongoose.model<IHolidayDocument>('Holiday', holidaySchema)

