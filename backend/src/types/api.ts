export const USER_ROLES = {
  BUSINESS_OWNER: 'business_owner',
  CUSTOMER: 'customer',
  PLATFORM_ADMIN: 'platform_admin',
} as const

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES]

export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T
}

export type DatabaseStatus = 'connected' | 'connecting' | 'disconnected' | 'disconnecting'

export interface HealthCheckData {
  service: string
  status: 'ok'
  environment: string
  uptimeSeconds: number
  timestamp: string
  database: {
    status: DatabaseStatus
  }
}
