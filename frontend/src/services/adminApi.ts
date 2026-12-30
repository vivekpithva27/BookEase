import type { ApiResponse } from '../types/api.ts'
import type {
  AdminActivityLogItem,
  AdminBusinessDetailsResponse,
  AdminBusinessItem,
  AdminDashboardAnalyticsResponse,
  AdminDashboardStatsResponse,
  AdminPaymentAnalyticsResponse,
  AdminPaymentRecord,
  AdminUserRecord,
  PlatformSettings,
} from '../types/admin.ts'
import type { BookingRecord } from '../types/booking.ts'
import { apiRequest } from './api.ts'

export function getAdminDashboardStats(): Promise<
  ApiResponse<AdminDashboardStatsResponse>
> {
  return apiRequest('/admin/dashboard/stats')
}

export function getAdminDashboardAnalytics(): Promise<
  ApiResponse<AdminDashboardAnalyticsResponse>
> {
  return apiRequest('/admin/dashboard/analytics')
}

export function listAdminUsers(params?: {
  search?: string
  role?: string
  status?: string
  page?: number
  limit?: number
}): Promise<
  ApiResponse<{
    users: AdminUserRecord[]
    pagination: { page: number; limit: number; totalItems: number; totalPages: number }
  }>
> {
  const q = new URLSearchParams()
  if (params?.search?.trim()) q.set('search', params.search.trim())
  if (params?.role && params.role !== 'all') q.set('role', params.role)
  if (params?.status && params.status !== 'all') q.set('status', params.status)
  if (params?.page) q.set('page', String(params.page))
  if (params?.limit) q.set('limit', String(params.limit))
  const qs = q.toString()
  return apiRequest(`/admin/users${qs ? `?${qs}` : ''}`)
}

export function updateAdminUserStatus(
  id: string,
  payload: { isActive: boolean; reason?: string },
): Promise<ApiResponse<{ user: AdminUserRecord }>> {
  return apiRequest(`/admin/users/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function listAdminBusinesses(params?: {
  search?: string
  status?: string
  page?: number
  limit?: number
}): Promise<
  ApiResponse<{
    businesses: AdminBusinessItem[]
    pagination: { page: number; limit: number; totalItems: number; totalPages: number }
  }>
> {
  const q = new URLSearchParams()
  if (params?.search?.trim()) q.set('search', params.search.trim())
  if (params?.status && params.status !== 'all') q.set('status', params.status)
  if (params?.page) q.set('page', String(params.page))
  if (params?.limit) q.set('limit', String(params.limit))
  const qs = q.toString()
  return apiRequest(`/admin/businesses${qs ? `?${qs}` : ''}`)
}

export function getAdminBusinessDetails(
  id: string,
): Promise<ApiResponse<AdminBusinessDetailsResponse>> {
  return apiRequest(`/admin/businesses/${encodeURIComponent(id)}`)
}

export function updateAdminBusinessStatus(
  id: string,
  payload: {
    businessStatus: 'active' | 'suspended' | 'inactive'
    reason?: string
  },
): Promise<ApiResponse<{ business: AdminBusinessItem }>> {
  return apiRequest(`/admin/businesses/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function listAdminAppointments(params?: {
  search?: string
  status?: string
  date?: string
  page?: number
  limit?: number
}): Promise<
  ApiResponse<{
    appointments: BookingRecord[]
    pagination: { page: number; limit: number; totalItems: number; totalPages: number }
  }>
> {
  const q = new URLSearchParams()
  if (params?.search?.trim()) q.set('search', params.search.trim())
  if (params?.status && params.status !== 'all') q.set('status', params.status)
  if (params?.date) q.set('date', params.date)
  if (params?.page) q.set('page', String(params.page))
  if (params?.limit) q.set('limit', String(params.limit))
  const qs = q.toString()
  return apiRequest(`/admin/appointments${qs ? `?${qs}` : ''}`)
}

export function listAdminPayments(params?: {
  status?: string
  page?: number
  limit?: number
}): Promise<
  ApiResponse<{
    payments: AdminPaymentRecord[]
    pagination: { page: number; limit: number; totalItems: number; totalPages: number }
  }>
> {
  const q = new URLSearchParams()
  if (params?.status && params.status !== 'all') q.set('status', params.status)
  if (params?.page) q.set('page', String(params.page))
  if (params?.limit) q.set('limit', String(params.limit))
  const qs = q.toString()
  return apiRequest(`/admin/payments${qs ? `?${qs}` : ''}`)
}

export function getAdminPaymentAnalytics(): Promise<
  ApiResponse<AdminPaymentAnalyticsResponse>
> {
  return apiRequest('/admin/payments/analytics')
}

export function listAdminActivityLogs(params?: {
  page?: number
  limit?: number
}): Promise<
  ApiResponse<{
    logs: AdminActivityLogItem[]
    pagination: { page: number; limit: number; totalItems: number; totalPages: number }
  }>
> {
  const q = new URLSearchParams()
  if (params?.page) q.set('page', String(params.page))
  if (params?.limit) q.set('limit', String(params.limit))
  const qs = q.toString()
  return apiRequest(`/admin/activity-logs${qs ? `?${qs}` : ''}`)
}

export function getAdminSettings(): Promise<
  ApiResponse<{ settings: PlatformSettings }>
> {
  return apiRequest('/admin/settings')
}

export function updateAdminSettings(
  payload: Omit<PlatformSettings, 'updatedAt'>,
): Promise<ApiResponse<{ settings: PlatformSettings }>> {
  return apiRequest('/admin/settings', {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}
