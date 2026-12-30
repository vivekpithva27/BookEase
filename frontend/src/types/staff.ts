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

export const DAY_LABELS: Record<DayOfWeek, string> = {
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  sunday: 'Sunday',
}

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

export interface StaffMember {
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

export interface StaffPayload {
  fullName: string
  email: string
  phone: string
  profileImage: string
  jobTitle: string
  description: string
  assignedServices: string[]
  status: StaffStatus
  sendInvite?: boolean
}

export interface StaffStats {
  total: number
  active: number
  inactive: number
}

export interface StaffListResponse {
  staff: StaffMember[]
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

export interface StaffProfileResponse {
  staff: StaffMember
  appointmentStats: {
    total: number
    upcoming: number
    completed: number
    cancelled: number
  }
  upcomingAppointments: StaffAppointmentSummary[]
  recentHistory: StaffAppointmentSummary[]
}
