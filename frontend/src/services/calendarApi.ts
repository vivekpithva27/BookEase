import type { ApiResponse } from '../types/api.ts'
import type { BookingRecord } from '../types/booking.ts'
import type {
  BusinessDayHours,
  BusinessHoursConfig,
  CalendarAvailabilityResponse,
  HolidayItem,
  SpecialWorkingHours,
} from '../types/calendar.ts'
import { apiRequest } from './api.ts'

export function getCalendarAppointments(params: {
  startDate: string
  endDate: string
  staffId?: string
  serviceId?: string
  status?: string
  search?: string
}): Promise<
  ApiResponse<{
    timezone: string
    startDate: string
    endDate: string
    appointments: BookingRecord[]
  }>
> {
  const query = new URLSearchParams({
    startDate: params.startDate,
    endDate: params.endDate,
  })
  if (params.staffId && params.staffId !== 'all') query.set('staffId', params.staffId)
  if (params.serviceId && params.serviceId !== 'all') {
    query.set('serviceId', params.serviceId)
  }
  if (params.status && params.status !== 'all') query.set('status', params.status)
  if (params.search?.trim()) query.set('search', params.search.trim())

  return apiRequest(`/calendar/appointments?${query.toString()}`)
}

export function getCalendarAvailability(params: {
  date: string
  staffId?: string
}): Promise<ApiResponse<CalendarAvailabilityResponse>> {
  const query = new URLSearchParams({ date: params.date })
  if (params.staffId && params.staffId !== 'all') query.set('staffId', params.staffId)
  return apiRequest<CalendarAvailabilityResponse>(
    `/calendar/availability?${query.toString()}`,
  )
}

export function getBusinessHours(): Promise<
  ApiResponse<{ businessHours: BusinessHoursConfig }>
> {
  return apiRequest<{ businessHours: BusinessHoursConfig }>(
    '/calendar/business-hours',
  )
}

export function updateBusinessHours(payload: {
  timezone?: string
  weeklyHours: BusinessDayHours[]
  specialHours: SpecialWorkingHours[]
}): Promise<ApiResponse<{ businessHours: BusinessHoursConfig }>> {
  return apiRequest<{ businessHours: BusinessHoursConfig }>(
    '/calendar/business-hours',
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
  )
}

export function listHolidays(): Promise<ApiResponse<{ holidays: HolidayItem[] }>> {
  return apiRequest<{ holidays: HolidayItem[] }>('/calendar/holidays')
}

export function createHoliday(payload: {
  title: string
  date: string
  isFullDay: boolean
  startTime?: string
  endTime?: string
  description?: string
}): Promise<ApiResponse<{ holiday: HolidayItem }>> {
  return apiRequest<{ holiday: HolidayItem }>('/calendar/holidays', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function deleteHoliday(id: string): Promise<ApiResponse<null>> {
  return apiRequest<null>(`/calendar/holidays/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export function rescheduleCalendarAppointment(
  id: string,
  payload: { appointmentDate: string; startTime: string; staffId?: string },
): Promise<ApiResponse<{ appointment: BookingRecord }>> {
  return apiRequest<{ appointment: BookingRecord }>(
    `/calendar/appointments/${encodeURIComponent(id)}/reschedule`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  )
}
