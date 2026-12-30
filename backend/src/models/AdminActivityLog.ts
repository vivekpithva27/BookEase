import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose'

export type AdminTargetType = 'user' | 'business' | 'settings' | 'system'

export interface SafeAdminActivityLog {
    id: string
    adminId: string
    adminEmail: string
    action: string
    targetType: AdminTargetType
    targetId: string
    reason: string
    metadata: Record<string, unknown>
    createdAt: string
}

export interface IAdminActivityLog {
    adminId: Types.ObjectId
    adminEmail: string
    action: string
    targetType: AdminTargetType
    targetId: string
    reason: string
    metadata: Record<string, unknown>
    createdAt: Date
    updatedAt: Date
}

export interface IAdminActivityLogDocument extends IAdminActivityLog, Document {
    toSafeLog(): SafeAdminActivityLog
}

const adminActivityLogSchema = new Schema<IAdminActivityLogDocument>(
    {
        adminId: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },
        adminEmail: {
            type: String,
            required: true,
            trim: true,
        },
        action: {
            type: String,
            required: true,
            trim: true,
            maxlength: 120,
        },
        targetType: {
            type: String,
            enum: ['user', 'business', 'settings', 'system'],
            required: true,
            index: true,
        },
        targetId: {
            type: String,
            required: true,
            trim: true,
        },
        reason: {
            type: String,
            trim: true,
            maxlength: 500,
            default: '',
        },
        metadata: {
            type: Schema.Types.Mixed,
            default: {},
        },
    },
    { timestamps: true },
)

adminActivityLogSchema.index({ createdAt: -1 })

adminActivityLogSchema.methods.toSafeLog = function toSafeLog(
    this: IAdminActivityLogDocument,
): SafeAdminActivityLog {
    return {
        id: String(this._id),
        adminId: String(this.adminId),
        adminEmail: this.adminEmail,
        action: this.action,
        targetType: this.targetType,
        targetId: this.targetId,
        reason: this.reason,
        metadata: (this.metadata ?? {}) as Record<string, unknown>,
        createdAt: this.createdAt.toISOString(),
    }
}

export const AdminActivityLog: Model<IAdminActivityLogDocument> =
    mongoose.models.AdminActivityLog ??
    mongoose.model<IAdminActivityLogDocument>(
        'AdminActivityLog',
        adminActivityLogSchema,
    )

