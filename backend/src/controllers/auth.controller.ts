import type { Request, Response } from 'express'
import {
  loginUser,
  refreshUserSession,
  registerUser,
  requestPasswordReset,
  resetUserPassword,
  revokeUserRefreshTokens,
  verifyPasswordResetToken,
} from '../services/auth.service.js'
import type { ApiResponse } from '../types/api.js'
import type { SafeUser } from '../types/auth.js'
import {
  clearAuthCookies,
  REFRESH_COOKIE_NAME,
  setAuthCookies,
} from '../utils/cookies.js'
import type {
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
} from '../validators/auth.validator.js'

const FORGOT_PASSWORD_MESSAGE =
  'If an account exists with that email address, we have sent password reset instructions.'

export async function register(
  req: Request<unknown, unknown, RegisterInput>,
  res: Response<ApiResponse<{ user: SafeUser }>>,
): Promise<void> {
  const session = await registerUser(req.body)
  setAuthCookies(
    res,
    session.accessToken,
    session.refreshToken,
    session.rememberMe,
  )

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    data: { user: session.user },
  })
}

export async function login(
  req: Request<unknown, unknown, LoginInput>,
  res: Response<ApiResponse<{ user: SafeUser }>>,
): Promise<void> {
  const session = await loginUser(req.body)
  setAuthCookies(
    res,
    session.accessToken,
    session.refreshToken,
    session.rememberMe,
  )

  res.status(200).json({
    success: true,
    message: 'Logged in successfully.',
    data: { user: session.user },
  })
}

export async function refresh(
  req: Request,
  res: Response<ApiResponse<{ user: SafeUser }>>,
): Promise<void> {
  const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined
  try {
    const session = await refreshUserSession(rawRefreshToken)
    setAuthCookies(
      res,
      session.accessToken,
      session.refreshToken,
      session.rememberMe,
    )
    res.status(200).json({
      success: true,
      message: 'Session refreshed.',
      data: { user: session.user },
    })
  } catch (error) {
    clearAuthCookies(res)
    throw error
  }
}

export async function logout(
  req: Request,
  res: Response<ApiResponse<null>>,
): Promise<void> {
  const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined
  await revokeUserRefreshTokens(rawRefreshToken)
  clearAuthCookies(res)

  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
    data: null,
  })
}

export function getMe(
  req: Request,
  res: Response<ApiResponse<{ user: SafeUser }>>,
): void {
  res.status(200).json({
    success: true,
    message: 'Authenticated user retrieved.',
    data: { user: req.user! },
  })
}

export async function forgotPassword(
  req: Request<unknown, unknown, ForgotPasswordInput>,
  res: Response<ApiResponse<null>>,
): Promise<void> {
  await requestPasswordReset(req.body)

  res.status(200).json({
    success: true,
    message: FORGOT_PASSWORD_MESSAGE,
    data: null,
  })
}

export async function checkResetToken(
  req: Request<{ token: string }>,
  res: Response<ApiResponse<{ valid: boolean }>>,
): Promise<void> {
  const valid = await verifyPasswordResetToken(req.params.token)

  res.status(200).json({
    success: true,
    message: valid
      ? 'Reset token is valid.'
      : 'Reset token is invalid or has expired.',
    data: { valid },
  })
}

export async function resetPassword(
  req: Request<unknown, unknown, ResetPasswordInput>,
  res: Response<ApiResponse<null>>,
): Promise<void> {
  await resetUserPassword(req.body)
  clearAuthCookies(res)

  res.status(200).json({
    success: true,
    message: 'Password has been updated. Please log in with your new password.',
    data: null,
  })
}
