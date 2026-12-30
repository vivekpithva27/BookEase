import mongoose, { Schema, type Document, type Model } from 'mongoose'
import { USER_ROLES, type UserRole } from '../types/api.js'
import type { SafeUser } from '../types/auth.js'
import { hashPassword } from '../utils/crypto.js'

export interface IUser {
  fullName: string
  email: string
  phone: string
  passwordHash: string
  role: UserRole
  businessName?: string
  businessType?: string
  businessDescription?: string
  businessLocation?: string
  businessLogo?: string
  timezone?: string
  businessStatus?: 'active' | 'suspended' | 'inactive'
  businessStatusReason?: string
  termsAcceptedAt?: Date
  isActive: boolean
  passwordResetTokenHash?: string
  passwordResetExpiresAt?: Date
  refreshTokenVersion: number
  lastLoginAt?: Date
  createdAt: Date
  updatedAt: Date
}

export interface IUserDocument extends IUser, Document {
  toSafeUser(): SafeUser
}

const userSchema = new Schema<IUserDocument>(
  {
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
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 25,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: Object.values(USER_ROLES),
      required: true,
      default: USER_ROLES.CUSTOMER,
    },
    businessName: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    businessType: {
      type: String,
      trim: true,
      maxlength: 80,
    },
    businessDescription: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    businessLocation: {
      type: String,
      trim: true,
      maxlength: 160,
    },
    businessLogo: {
      type: String,
      trim: true,
      maxlength: 2048,
    },
    timezone: {
      type: String,
      trim: true,
      default: 'Asia/Kolkata',
    },
    businessStatus: {
      type: String,
      enum: ['active', 'suspended', 'inactive'],
      default: 'active',
    },
    businessStatusReason: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    termsAcceptedAt: {
      type: Date,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    passwordResetTokenHash: {
      type: String,
      select: false,
    },
    passwordResetExpiresAt: {
      type: Date,
      select: false,
    },
    refreshTokenVersion: {
      type: Number,
      default: 0,
      select: false,
    },
    lastLoginAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  },
)

// Safeguard: never persist an unhashed password even if created outside authService.
userSchema.pre('save', async function hashIfNeeded() {
  if (!this.isModified('passwordHash')) return
  if (!this.passwordHash.startsWith('$2')) {
    this.passwordHash = await hashPassword(this.passwordHash)
  }
})

userSchema.methods.toSafeUser = function toSafeUser(this: IUserDocument): SafeUser {
  return {
    id: String(this._id),
    fullName: this.fullName,
    email: this.email,
    phone: this.phone,
    role: this.role,
    ...(this.businessName ? { businessName: this.businessName } : {}),
    ...(this.businessType ? { businessType: this.businessType } : {}),
    isActive: this.isActive,
    ...(this.lastLoginAt ? { lastLoginAt: this.lastLoginAt.toISOString() } : {}),
    createdAt: this.createdAt.toISOString(),
    updatedAt: this.updatedAt.toISOString(),
  }
}

export const User: Model<IUserDocument> =
  mongoose.models.User ?? mongoose.model<IUserDocument>('User', userSchema)
