export const STAFF_STATUSES = ['active', 'inactive'] as const
export type StaffStatus = (typeof STAFF_STATUSES)[number]

export const INVITATION_STATUSES = ['not_sent', 'pending', 'accepted'] as const
export type InvitationStatus = (typeof INVITATION_STATUSES)[number]

export const DAYS_OF_WEEK = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const

export type DayOfWeek = (typeof DAYS_OF_WEEK)[number]

export interface TimeInterval {
  startTime: string
  endTime: string
}

export interface DayWorkingHours {
  day: DayOfWeek
  isAvailable: boolean
  intervals: TimeInterval[]
  breaks: TimeInterval[]
}

export interface AssignedServiceSummary {
  id: string
  name: string
  category: string
  duration: number
  status: string
}

export interface SafeStaff {
  id: string
  businessOwnerId: string
  workspaceId: string
  fullName: string
  email: string
  phone: string
  profileImage: string
  jobTitle: string
  description: string
  assignedServices: AssignedServiceSummary[]
  workingHours: DayWorkingHours[]
  status: StaffStatus
  invitationStatus: InvitationStatus
  invitationSentAt?: string
  invitationAcceptedAt?: string
  isArchived: boolean
  createdAt: string
  updatedAt: string
}

export interface StaffStats {
  total: number
  active: number
  inactive: number
}

export interface StaffListQuery {
  search?: string
  role?: string
  status?: StaffStatus | 'all'
  page: number
  limit: number
}

export interface StaffListResult {
  staff: SafeStaff[]
  pagination: {
    page: number
    limit: number
    totalItems: number
    totalPages: number
  }
  stats: StaffStats
  roles: string[]
}

export interface StaffAppointmentSummary {
  id: string
  customerName: string
  serviceName: string
  date: string
  time: string
  status: string
}

export interface StaffProfileDetails {
  staff: SafeStaff
  appointmentStats: {
    total: number
    upcoming: number
    completed: number
    cancelled: number
  }
  upcomingAppointments: StaffAppointmentSummary[]
  recentHistory: StaffAppointmentSummary[]
}
