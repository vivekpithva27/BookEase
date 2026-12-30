import { rateLimit } from 'express-rate-limit'
import { env } from '../config/env.js'

const buildLimiter = (max: number, message: string) =>
  rateLimit({
    windowMs: env.rateLimit.windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message,
    },
  })

export const loginRateLimiter = buildLimiter(
  env.rateLimit.loginMax,
  'Too many login attempts. Please try again later.',
)

export const registerRateLimiter = buildLimiter(
  15,
  'Too many registration attempts. Please try again later.',
)

export const forgotPasswordRateLimiter = buildLimiter(
  5,
  'Too many password reset requests. Please try again later.',
)

export const resetPasswordRateLimiter = buildLimiter(
  10,
  'Too many password reset attempts. Please try again later.',
)
