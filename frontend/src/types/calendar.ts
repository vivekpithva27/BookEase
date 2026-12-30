import type { DayOfWeek, TimeInterval } from './staff.ts'

export type CalendarViewMode = 'day' | 'week' | 'month'

export interface BusinessDayHours {
  day: DayOfWeek
  isClosed: boolean
  openTime: string
  closeTime: string
  breaks: TimeInterval[]
}

export interface SpecialWorkingHours {
  date: string
  isClosed: boolean
  openTime: string
  closeTime: string
  breaks: TimeInterval[]
  note: string
}

export interface BusinessHoursConfig {
  id: string
  workspaceId: string
  businessOwnerId: string
  timezone: string
  weeklyHours: BusinessDayHours[]
  specialHours: SpecialWorkingHours[]
  updatedAt: string
}

export interface HolidayItem {
  id: string
  workspaceId: string
  businessOwnerId: string
  title: string
  date: string
  isFullDay: boolean
  startTime: string
  endTime: string
  description: string
  createdAt: string
}

export interface StaffScheduleSummary {
  staffId: string
  fullName: string
  jobTitle: string
  status: string
  isAvailable: boolean
  intervals: TimeInterval[]
  breaks: TimeInterval[]
  appointmentCount: number
}

export interface CalendarAvailabilityResponse {
  date: string
  dayOfWeek: DayOfWeek
  holidays: HolidayItem[]
  businessHours: BusinessHoursConfig | null
  staffSchedules: StaffScheduleSummary[]
}
