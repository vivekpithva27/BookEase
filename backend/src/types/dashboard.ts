export type AppointmentStatus =
  | 'pending'
  | 'confirmed'
  | 'completed'
  | 'cancelled'
  | 'rejected'

export interface MetricComparison {
  percentageChange: number
  direction: 'up' | 'down' | 'flat'
  label: string
}

export interface DashboardMetrics {
  totalAppointments: number
  todaysAppointments: number
  totalCustomers: number
  totalRevenue: number
  currency: 'INR'
  comparisonsAvailable: boolean
  comparisons?: {
    totalAppointments?: MetricComparison
    todaysAppointments?: MetricComparison
    totalCustomers?: MetricComparison
    totalRevenue?: MetricComparison
  }
}

export interface TrendPoint {
  label: string
  value: number
}

export interface StatusDistributionItem {
  status: AppointmentStatus
  label: string
  count: number
}

export interface DashboardCharts {
  appointmentTrends: TrendPoint[]
  monthlyRevenue: TrendPoint[]
  bookingStatusDistribution: StatusDistributionItem[]
  customerGrowth: TrendPoint[]
}

export interface UpcomingAppointmentItem {
  id: string
  customerName: string
  serviceName: string
  staffName: string
  date: string
  time: string
  status: AppointmentStatus
  notes?: string
  amount?: number
}

export interface ScheduleTimelineItem {
  id: string
  time: string
  customerName: string
  serviceName: string
  staffName: string
  status: AppointmentStatus
}

export type ActivityType =
  | 'appointment_created'
  | 'appointment_confirmed'
  | 'customer_registered'
  | 'payment_received'

export interface RecentActivityItem {
  id: string
  type: ActivityType
  title: string
  description: string
  timestamp: string
}

export interface BusinessWorkspaceInfo {
  ownerId: string
  ownerName: string
  ownerEmail: string
  businessName: string
  businessType: string
}

export interface DashboardModuleAvailability {
  appointments: boolean
  services: boolean
  staff: boolean
  customers: boolean
  payments: boolean
  invoices: boolean
}

export interface BusinessDashboardOverview {
  workspace: BusinessWorkspaceInfo
  dataSource: 'live'
  modulesReady: DashboardModuleAvailability
  metrics: DashboardMetrics
  charts: DashboardCharts
  upcomingAppointments: UpcomingAppointmentItem[]
  todaysSchedule: ScheduleTimelineItem[]
  recentActivities: RecentActivityItem[]
  generatedAt: string
}
