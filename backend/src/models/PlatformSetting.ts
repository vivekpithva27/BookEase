import mongoose, { Schema, type Document, type Model } from 'mongoose'

export interface SafePlatformSetting {
    platformName: string
    supportEmail: string
    supportPhone: string
    defaultTimezone: string
    maintenanceMode: boolean
    platformNotificationsEnabled: boolean
    updatedAt: string
}

export interface IPlatformSetting {
    key: string
    platformName: string
    supportEmail: string
    supportPhone: string
    defaultTimezone: string
    maintenanceMode: boolean
    platformNotificationsEnabled: boolean
    createdAt: Date
    updatedAt: Date
}

export interface IPlatformSettingDocument extends IPlatformSetting, Document {
    toSafeSetting(): SafePlatformSetting
}

const platformSettingSchema = new Schema<IPlatformSettingDocument>(
    {
        key: {
            type: String,
            default: 'platform',
            unique: true,
        },
        platformName: {
            type: String,
            trim: true,
            default: 'BookEase',
            maxlength: 80,
        },
        supportEmail: {
            type: String,
            trim: true,
            default: 'support@bookease.example',
            maxlength: 120,
        },
        supportPhone: {
            type: String,
            trim: true,
            default: '',
            maxlength: 30,
        },
        defaultTimezone: {
            type: String,
            trim: true,
            default: 'Asia/Kolkata',
            maxlength: 80,
        },
        maintenanceMode: {
            type: Boolean,
            default: false,
        },
        platformNotificationsEnabled: {
            type: Boolean,
            default: true,
        },
    },
    { timestamps: true },
)

platformSettingSchema.methods.toSafeSetting = function toSafeSetting(
    this: IPlatformSettingDocument,
): SafePlatformSetting {
    return {
        platformName: this.platformName,
        supportEmail: this.supportEmail,
        supportPhone: this.supportPhone,
        defaultTimezone: this.defaultTimezone,
        maintenanceMode: this.maintenanceMode,
        platformNotificationsEnabled: this.platformNotificationsEnabled,
        updatedAt: this.updatedAt.toISOString(),
    }
}

export const PlatformSetting: Model<IPlatformSettingDocument> =
    mongoose.models.PlatformSetting ??
    mongoose.model<IPlatformSettingDocument>(
        'PlatformSetting',
        platformSettingSchema,
    )

