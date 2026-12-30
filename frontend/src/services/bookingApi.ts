import type { ApiResponse } from '../types/api.ts'
import type {
  AvailabilityResponse,
  BookableBusiness,
  BookingRecord,
  CreateBookingPayload,
} from '../types/booking.ts'
import type { AppointmentStatus } from '../types/dashboard.ts'
import type { ServiceItem } from '../types/service.ts'
import type { StaffMember } from '../types/staff.ts'
import { apiRequest } from './api.ts'

export function listBookableBusinesses(params?: {
  search?: string
  category?: string
}): Promise<
  ApiResponse<{ businesses: BookableBusiness[]; categories: string[] }>
> {
  const query = new URLSearchParams()
  if (params?.search?.trim()) query.set('search', params.search.trim())
  if (params?.category && params.category !== 'all') {
    query.set('category', params.category)
  }
  const qs = query.toString()
  return apiRequest<{ businesses: BookableBusiness[]; categories: string[] }>(
    `/bookings/businesses${qs ? `?${qs}` : ''}`,
    { skipRefresh: true },
  )
}

export function listBusinessServices(
  businessId: string,
): Promise<ApiResponse<{ services: ServiceItem[] }>> {
  return apiRequest<{ services: ServiceItem[] }>(
    `/bookings/businesses/${encodeURIComponent(businessId)}/services`,
    { skipRefresh: true },
  )
}

export function listBusinessStaff(
  businessId: string,
  serviceId?: string,
): Promise<ApiResponse<{ staff: StaffMember[] }>> {
  const qs = serviceId ? `?serviceId=${encodeURIComponent(serviceId)}` : ''
  return apiRequest<{ staff: StaffMember[] }>(
    `/bookings/businesses/${encodeURIComponent(businessId)}/staff${qs}`,
    { skipRefresh: true },
  )
}

export function getBookingAvailability(params: {
  businessId: string
  serviceId: string
  date: string
  staffId?: string
  excludeAppointmentId?: string
}): Promise<ApiResponse<AvailabilityResponse>> {
  const query = new URLSearchParams({
    businessId: params.businessId,
    serviceId: params.serviceId,
    date: params.date,
  })
  if (params.staffId) query.set('staffId', params.staffId)
  if (params.excludeAppointmentId) {
    query.set('excludeAppointmentId', params.excludeAppointmentId)
  }
  return apiRequest<AvailabilityResponse>(
    `/bookings/availability?${query.toString()}`,
    { skipRefresh: true },
  )
}

export function createBooking(
  payload: CreateBookingPayload,
): Promise<ApiResponse<{ booking: BookingRecord }>> {
  return apiRequest<{ booking: BookingRecord }>('/bookings', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function getMyBookings(params?: {
  scope?: 'upcoming' | 'past' | 'all'
  page?: number
  limit?: number
}): Promise<
  ApiResponse<{
    bookings: BookingRecord[]
    pagination: {
      page: number
      limit: number
      totalItems: number
      totalPages: number
    }
  }>
> {
  const query = new URLSearchParams()
  if (params?.scope) query.set('scope', params.scope)
  if (params?.page) query.set('page', String(params.page))
  if (params?.limit) query.set('limit', String(params.limit))
  const qs = query.toString()
  return apiRequest(`/bookings/my-bookings${qs ? `?${qs}` : ''}`)
}

export function cancelBooking(
  id: string,
  reason = '',
): Promise<ApiResponse<{ booking: BookingRecord }>> {
  return apiRequest<{ booking: BookingRecord }>(
    `/bookings/${encodeURIComponent(id)}/cancel`,
    {
      method: 'PATCH',
      body: JSON.stringify({ reason }),
    },
  )
}

export function rescheduleBooking(
  id: string,
  payload: { appointmentDate: string; startTime: string },
): Promise<ApiResponse<{ booking: BookingRecord }>> {
  return apiRequest<{ booking: BookingRecord }>(
    `/bookings/${encodeURIComponent(id)}/reschedule`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  )
}

export function listBusinessAppointments(params?: {
  search?: string
  status?: 'all' | AppointmentStatus
  scope?: 'today' | 'upcoming' | 'all'
  page?: number
  limit?: number
}): Promise<
  ApiResponse<{
    appointments: BookingRecord[]
    pagination: {
      page: number
      limit: number
      totalItems: number
      totalPages: number
    }
  }>
> {
  const query = new URLSearchParams()
  if (params?.search?.trim()) query.set('search', params.search.trim())
  if (params?.status && params.status !== 'all') query.set('status', params.status)
  if (params?.scope) query.set('scope', params.scope)
  if (params?.page) query.set('page', String(params.page))
  if (params?.limit) query.set('limit', String(params.limit))
  const qs = query.toString()
  return apiRequest(`/appointments${qs ? `?${qs}` : ''}`)
}

export function updateBusinessAppointmentStatus(
  id: string,
  status: AppointmentStatus,
): Promise<ApiResponse<{ appointment: BookingRecord }>> {
  return apiRequest<{ appointment: BookingRecord }>(
    `/appointments/${encodeURIComponent(id)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
  )
}
