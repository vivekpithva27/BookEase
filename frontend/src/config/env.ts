const rawApiBaseUrl =
  (import.meta.env.VITE_API_URL as string | undefined) ??
  (import.meta.env.VITE_API_BASE_URL as string | undefined)

/**
 * Base URL for BookEase REST API requests.
 * Defaults to "/api/v1" so Vite's dev proxy forwards requests to the backend.
 */
export const env = {
  apiBaseUrl: (rawApiBaseUrl?.trim() || '/api/v1').replace(/\/+$/, ''),
} as const
