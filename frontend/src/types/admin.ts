import type { UserRole } from './api.ts'
import type { AuthUser } from './auth.ts'
import type { BookingRecord } from './booking.ts'
import type { PaymentRecord } from './payment.ts'
import type { ServiceItem } from './service.ts'
import type { StaffMember } from './staff.ts'

export type AdminSection =
  | 'overview'
  | 'users'
  | 'businesses'
  | 'appointments'
  | 'payments'
  | 'activity'
  | 'settings'

export interface AdminDashboardStatsResponse {
  stats: {
    totalUsers: number
    totalBusinessOwners: number
    totalCustomers: number
    totalBusinesses: number
    activeBusinesses: number
    newRegistrations: number
    totalAppointments: number
    grossPaymentVolume: number
    platformRevenue: number
    platformCommissionConfigured: boolean
    currency: string
  }
  recentRegistrations: Array<{
    id: string
    fullName: string
    email: string
    role: UserRole
    businessName?: string
    isActive: boolean
    createdAt: string
  }>
  recentAppointments: BookingRecord[]
  recentActivities: AdminActivityLogItem[]
}

export interface AdminAnalyticsPoint {
  label: string
  value: number
}

export interface AdminDashboardAnalyticsResponse {
  userGrowth: AdminAnalyticsPoint[]
  businessGrowth: AdminAnalyticsPoint[]
  appointmentTrends: AdminAnalyticsPoint[]
  revenueOverview: AdminAnalyticsPoint[]
}

export interface AdminBusinessItem {
  id: string
  businessName: string
  businessType: string
  businessLocation: string
  businessStatus: 'active' | 'suspended' | 'inactive'
  businessStatusReason: string
  ownerName: string
  ownerEmail: string
  ownerPhone: string
  isActive: boolean
  createdAt: string
}

export interface AdminBusinessDetailsResponse {
  business: AdminBusinessItem
  services: ServiceItem[]
  staff: StaffMember[]
  appointmentStats: {
    total: number
    completed: number
  }
}

export interface AdminPaymentAnalyticsResponse {
  grossPaymentVolume: number
  successfulCount: number
  failedVolume: number
  failedCount: number
  pendingVolume: number
  pendingCount: number
  refundVolume: number
  platformRevenue: number
  platformCommissionConfigured: boolean
  currency: string
}

export interface AdminActivityLogItem {
  id: string
  adminId: string
  adminEmail: string
  action: string
  targetType: 'user' | 'business' | 'settings' | 'system'
  targetId: string
  reason: string
  metadata: Record<string, unknown>
  createdAt: string
}

export interface PlatformSettings {
  platformName: string
  supportEmail: string
  supportPhone: string
  defaultTimezone: string
  maintenanceMode: boolean
  platformNotificationsEnabled: boolean
  updatedAt: string
}

export type AdminUserRecord = AuthUser
export type AdminPaymentRecord = PaymentRecord
