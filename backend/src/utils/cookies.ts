import type { CookieOptions, Response } from 'express'
import { env } from '../config/env.js'

export const ACCESS_COOKIE_NAME = 'be_access_token'
export const REFRESH_COOKIE_NAME = 'be_refresh_token'

const baseCookieOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: env.isProduction,
  sameSite: env.isProduction ? 'none' : 'lax',
})

export function setAuthCookies(
  res: Response,
  accessToken: string,
  refreshToken: string,
  rememberMe: boolean,
): void {
  res.cookie(ACCESS_COOKIE_NAME, accessToken, {
    ...baseCookieOptions(),
    path: '/',
    maxAge: env.jwt.accessMaxAgeMs,
  })

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    ...baseCookieOptions(),
    path: '/api/v1/auth',
    ...(rememberMe
      ? { maxAge: env.jwt.refreshRememberMaxAgeMs }
      : {}),
  })
}

export function clearAuthCookies(res: Response): void {
  res.clearCookie(ACCESS_COOKIE_NAME, {
    ...baseCookieOptions(),
    path: '/',
  })
  res.clearCookie(REFRESH_COOKIE_NAME, {
    ...baseCookieOptions(),
    path: '/api/v1/auth',
  })
}
