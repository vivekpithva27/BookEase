import type { ApiResponse } from '../types/api.ts'
import type {
  DayWorkingHours,
  StaffListResponse,
  StaffMember,
  StaffPayload,
  StaffProfileResponse,
  StaffStatus,
} from '../types/staff.ts'
import { apiRequest } from './api.ts'

export interface ListStaffParams {
  search?: string
  role?: string
  status?: 'all' | StaffStatus
  page?: number
  limit?: number
}

export function listStaff(
  params: ListStaffParams = {},
): Promise<ApiResponse<StaffListResponse>> {
  const query = new URLSearchParams()
  if (params.search?.trim()) query.set('search', params.search.trim())
  if (params.role && params.role !== 'all') query.set('role', params.role)
  if (params.status && params.status !== 'all') query.set('status', params.status)
  if (params.page) query.set('page', String(params.page))
  if (params.limit) query.set('limit', String(params.limit))

  const qs = query.toString()
  return apiRequest<StaffListResponse>(`/staff${qs ? `?${qs}` : ''}`)
}

export function getStaffProfile(
  id: string,
): Promise<ApiResponse<StaffProfileResponse>> {
  return apiRequest<StaffProfileResponse>(`/staff/${encodeURIComponent(id)}`)
}

export function createStaff(
  payload: StaffPayload,
): Promise<ApiResponse<{ staff: StaffMember; emailSent: boolean }>> {
  return apiRequest<{ staff: StaffMember; emailSent: boolean }>('/staff', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateStaff(
  id: string,
  payload: Omit<StaffPayload, 'sendInvite'>,
): Promise<ApiResponse<{ staff: StaffMember }>> {
  return apiRequest<{ staff: StaffMember }>(`/staff/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function updateStaffStatus(
  id: string,
  status: StaffStatus,
): Promise<ApiResponse<{ staff: StaffMember }>> {
  return apiRequest<{ staff: StaffMember }>(
    `/staff/${encodeURIComponent(id)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
  )
}

export function updateStaffWorkingHours(
  id: string,
  workingHours: DayWorkingHours[],
): Promise<ApiResponse<{ staff: StaffMember }>> {
  return apiRequest<{ staff: StaffMember }>(
    `/staff/${encodeURIComponent(id)}/working-hours`,
    {
      method: 'PUT',
      body: JSON.stringify({ workingHours }),
    },
  )
}

export function sendStaffInvite(
  id: string,
): Promise<ApiResponse<{ staff: StaffMember; emailSent: boolean }>> {
  return apiRequest<{ staff: StaffMember; emailSent: boolean }>(
    `/staff/${encodeURIComponent(id)}/invite`,
    { method: 'POST' },
  )
}

export function verifyStaffInvitation(
  token: string,
): Promise<ApiResponse<{ valid: boolean; staffName?: string }>> {
  return apiRequest<{ valid: boolean; staffName?: string }>(
    `/staff/invitations/verify/${encodeURIComponent(token)}`,
    { skipRefresh: true },
  )
}

export function acceptStaffInvitation(token: string): Promise<ApiResponse<null>> {
  return apiRequest<null>('/staff/invitations/accept', {
    method: 'POST',
    body: JSON.stringify({ token }),
    skipRefresh: true,
  })
}

export function deleteStaff(id: string): Promise<
  ApiResponse<{
    action: 'deleted' | 'archived'
    id: string
    staff?: StaffMember
  }>
> {
  return apiRequest<{
    action: 'deleted' | 'archived'
    id: string
    staff?: StaffMember
  }>(`/staff/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
