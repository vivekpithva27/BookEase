import { env } from '../config/env.ts'
import type { ApiResponse, HealthCheckData } from '../types/api.ts'

export class ApiClientError extends Error {
  public readonly statusCode: number
  public readonly errors?: Record<string, string>

  constructor(
    message: string,
    statusCode: number,
    errors?: Record<string, string>,
  ) {
    super(message)
    this.name = 'ApiClientError'
    this.statusCode = statusCode
    this.errors = errors
  }
}

interface ApiErrorBody {
  success?: boolean
  message?: string
  errors?: Record<string, string>
}

let inFlightRefresh: Promise<boolean> | null = null

async function attemptSessionRefresh(): Promise<boolean> {
  if (!inFlightRefresh) {
    inFlightRefresh = fetch(`${env.apiBaseUrl}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        inFlightRefresh = null
      })
  }
  return inFlightRefresh
}

export interface ApiRequestOptions extends RequestInit {
  skipRefresh?: boolean
}

export async function apiRequest<T>(
  endpoint: string,
  options: ApiRequestOptions = {},
): Promise<ApiResponse<T>> {
  const { skipRefresh = false, headers, ...fetchOptions } = options
  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`

  const performFetch = () =>
    fetch(`${env.apiBaseUrl}${normalizedEndpoint}`, {
      ...fetchOptions,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
    })

  let response = await performFetch()

  // Silently refresh short-lived access cookie once on 401 for protected endpoints.
  if (
    response.status === 401 &&
    !skipRefresh &&
    !normalizedEndpoint.startsWith('/auth/login') &&
    !normalizedEndpoint.startsWith('/auth/register') &&
    !normalizedEndpoint.startsWith('/auth/refresh') &&
    !normalizedEndpoint.startsWith('/auth/logout')
  ) {
    const refreshed = await attemptSessionRefresh()
    if (refreshed) {
      response = await performFetch()
    }
  }

  const payload = (await response.json().catch(() => null)) as
    | (ApiResponse<T> & ApiErrorBody)
    | null

  if (!response.ok || !payload || payload.success === false) {
    throw new ApiClientError(
      payload?.message || `Request failed with status ${response.status}`,
      response.status,
      payload?.errors,
    )
  }

  return payload
}

export async function getApiHealth(): Promise<ApiResponse<HealthCheckData>> {
  return apiRequest<HealthCheckData>('/health', { skipRefresh: true })
}
