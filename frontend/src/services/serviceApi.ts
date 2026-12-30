import type { ApiResponse } from '../types/api.ts'
import type {
  ServiceItem,
  ServiceListResponse,
  ServicePayload,
  ServiceStatus,
} from '../types/service.ts'
import { apiRequest } from './api.ts'

export interface ListServicesParams {
  search?: string
  category?: string
  status?: 'all' | ServiceStatus
  page?: number
  limit?: number
}

export function listServices(
  params: ListServicesParams = {},
): Promise<ApiResponse<ServiceListResponse>> {
  const query = new URLSearchParams()
  if (params.search?.trim()) query.set('search', params.search.trim())
  if (params.category && params.category !== 'all') {
    query.set('category', params.category)
  }
  if (params.status && params.status !== 'all') {
    query.set('status', params.status)
  }
  if (params.page) query.set('page', String(params.page))
  if (params.limit) query.set('limit', String(params.limit))

  const qs = query.toString()
  return apiRequest<ServiceListResponse>(`/services${qs ? `?${qs}` : ''}`)
}

export function getServiceById(
  id: string,
): Promise<ApiResponse<{ service: ServiceItem }>> {
  return apiRequest<{ service: ServiceItem }>(`/services/${encodeURIComponent(id)}`)
}

export function createService(
  payload: ServicePayload,
): Promise<ApiResponse<{ service: ServiceItem }>> {
  return apiRequest<{ service: ServiceItem }>('/services', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateService(
  id: string,
  payload: ServicePayload,
): Promise<ApiResponse<{ service: ServiceItem }>> {
  return apiRequest<{ service: ServiceItem }>(
    `/services/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
  )
}

export function updateServiceStatus(
  id: string,
  status: ServiceStatus,
): Promise<ApiResponse<{ service: ServiceItem }>> {
  return apiRequest<{ service: ServiceItem }>(
    `/services/${encodeURIComponent(id)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
  )
}

export function deleteService(id: string): Promise<
  ApiResponse<{
    action: 'deleted' | 'archived'
    id: string
    service?: ServiceItem
  }>
> {
  return apiRequest<{
    action: 'deleted' | 'archived'
    id: string
    service?: ServiceItem
  }>(`/services/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}
