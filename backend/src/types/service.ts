export const SERVICE_STATUSES = ['active', 'inactive'] as const
export type ServiceStatus = (typeof SERVICE_STATUSES)[number]

export const SERVICE_CURRENCIES = ['INR', 'USD', 'EUR', 'GBP'] as const
export type ServiceCurrency = (typeof SERVICE_CURRENCIES)[number]

export interface SafeService {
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

export interface ServiceListQuery {
  search?: string
  category?: string
  status?: ServiceStatus | 'all'
  page: number
  limit: number
}

export interface ServiceStats {
  total: number
  active: number
  inactive: number
}

export interface ServiceListResult {
  services: SafeService[]
  pagination: {
    page: number
    limit: number
    totalItems: number
    totalPages: number
  }
  stats: ServiceStats
  categories: string[]
}
