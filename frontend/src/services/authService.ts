import type { ApiResponse } from '../types/api.ts'
import type {
  AuthUser,
  LoginPayload,
  RegisterPayload,
  ResetPasswordPayload,
} from '../types/auth.ts'
import { apiRequest } from './api.ts'

export function registerAccount(
  payload: RegisterPayload,
): Promise<ApiResponse<{ user: AuthUser }>> {
  return apiRequest<{ user: AuthUser }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipRefresh: true,
  })
}

export function loginAccount(
  payload: LoginPayload,
): Promise<ApiResponse<{ user: AuthUser }>> {
  return apiRequest<{ user: AuthUser }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipRefresh: true,
  })
}

export function logoutAccount(): Promise<ApiResponse<null>> {
  return apiRequest<null>('/auth/logout', {
    method: 'POST',
    skipRefresh: true,
  })
}

export function getCurrentUser(): Promise<ApiResponse<{ user: AuthUser }>> {
  return apiRequest<{ user: AuthUser }>('/auth/me')
}

export function requestPasswordReset(
  email: string,
): Promise<ApiResponse<null>> {
  return apiRequest<null>('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
    skipRefresh: true,
  })
}

export function verifyResetToken(
  token: string,
): Promise<ApiResponse<{ valid: boolean }>> {
  return apiRequest<{ valid: boolean }>(
    `/auth/verify-reset-token/${encodeURIComponent(token)}`,
    { skipRefresh: true },
  )
}

export function resetPassword(
  payload: ResetPasswordPayload,
): Promise<ApiResponse<null>> {
  return apiRequest<null>('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipRefresh: true,
  })
}
