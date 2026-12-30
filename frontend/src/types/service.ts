export const SERVICE_STATUSES = ['active', 'inactive'] as const
export type ServiceStatus = (typeof SERVICE_STATUSES)[number]

export const SERVICE_CURRENCIES = ['INR', 'USD', 'EUR', 'GBP'] as const
export type ServiceCurrency = (typeof SERVICE_CURRENCIES)[number]

export interface ServiceItem {
  id: string
  businessOwnerId: string
  workspaceId: string
  name: string
  category: string
  description: string
  image: string
  duration: number
  price: number
  currency: ServiceCurrency
  bufferBefore: number
  bufferAfter: number
  advanceBookingDays: number
  minimumAdvanceHours: number
  status: ServiceStatus
  isArchived: boolean
  createdAt: string
  updatedAt: string
}

export interface ServicePayload {
  name: string
  category: string
  description: string
  image: string
  duration: number
  price: number
  currency: ServiceCurrency
  bufferBefore: number
  bufferAfter: number
  advanceBookingDays: number
  minimumAdvanceHours: number
  status: ServiceStatus
}

export interface ServiceStats {
  total: number
  active: number
  inactive: number
}

export interface ServiceListResponse {
  services: ServiceItem[]
  pagination: {
    page: number
    limit: number
    totalItems: number
    totalPages: number
  }
  stats: ServiceStats
  categories: string[]
}

export const SERVICE_CATEGORY_PRESETS = [
  'General',
  'Consultation',
  'Hair & Beauty',
  'Health & Wellness',
  'Fitness & Coaching',
  'Home Services',
  'Repair & Maintenance',
] as const

export const CURRENCY_OPTIONS = [
  { value: 'INR', label: 'INR (₹)' },
  { value: 'USD', label: 'USD ($)' },
  { value: 'EUR', label: 'EUR (€)' },
  { value: 'GBP', label: 'GBP (£)' },
]
