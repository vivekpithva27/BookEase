import type { ApiResponse } from '../types/api.ts'
import type { BusinessDashboardOverview } from '../types/dashboard.ts'
import { apiRequest } from './api.ts'

export function getBusinessDashboardOverview(): Promise<
  ApiResponse<BusinessDashboardOverview>
> {
  return apiRequest<BusinessDashboardOverview>('/dashboard/business/overview')
}
