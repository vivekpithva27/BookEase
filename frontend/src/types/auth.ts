import type { UserRole } from './api.ts'

export type PublicRegistrationRole = 'business_owner' | 'customer'

export interface AuthUser {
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

export interface RegisterPayload {
  fullName: string
  email: string
  phone: string
  password: string
  confirmPassword: string
  role: PublicRegistrationRole
  businessName?: string
  businessType?: string
  acceptTerms: true
}

export interface LoginPayload {
  email: string
  password: string
  rememberMe: boolean
}

export interface ResetPasswordPayload {
  token: string
  password: string
  confirmPassword: string
}

export const ROLE_LABELS: Record<UserRole, string> = {
  business_owner: 'Business Owner',
  customer: 'Customer',
  platform_admin: 'Platform Administrator',
}

export const ROLE_DASHBOARD_ROUTES: Record<UserRole, string> = {
  business_owner: '/dashboard/business',
  customer: '/dashboard/customer',
  platform_admin: '/dashboard/admin',
}

export const BUSINESS_TYPE_OPTIONS = [
  { value: 'Salon & Beauty', label: 'Salon & Beauty' },
  { value: 'Clinic & Healthcare', label: 'Clinic & Healthcare' },
  { value: 'Consulting & Advisory', label: 'Consulting & Advisory' },
  { value: 'Fitness & Wellness', label: 'Fitness & Wellness' },
  { value: 'Home & Local Services', label: 'Home & Local Services' },
  { value: 'Education & Coaching', label: 'Education & Coaching' },
  { value: 'Other Service Business', label: 'Other Service Business' },
]
