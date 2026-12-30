import type { UserRole } from './api.js'

export const PUBLIC_REGISTRATION_ROLES = [
  'business_owner',
  'customer',
] as const

export type PublicRegistrationRole = (typeof PUBLIC_REGISTRATION_ROLES)[number]

export interface SafeUser {
  id: string
  fullName: string
  email: string
  phone: string
  role: UserRole
  businessName?: string
  businessType?: string
  isActive: boolean
  lastLoginAt?: string
  createdAt: string
  updatedAt: string
}

export interface AccessTokenPayload {
  sub: string
  role: UserRole
  type: 'access'
}

export interface RefreshTokenPayload {
  sub: string
  role: UserRole
  ver: number
  rememberMe: boolean
  type: 'refresh'
}
