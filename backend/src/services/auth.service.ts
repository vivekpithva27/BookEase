import { env } from '../config/env.js'
import { User } from '../models/User.js'
import type { SafeUser } from '../types/auth.js'
import { AppError } from '../utils/AppError.js'
import {
  comparePassword,
  generateResetToken,
  hashPassword,
  hashResetToken,
} from '../utils/crypto.js'
import { sendNotificationEmail, sendPasswordResetEmail } from '../utils/email.js'
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/jwt.js'
import type {
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
} from '../validators/auth.validator.js'

export interface AuthSessionResult {
  user: SafeUser
  accessToken: string
  refreshToken: string
  rememberMe: boolean
}

export async function registerUser(
  input: RegisterInput,
): Promise<AuthSessionResult> {
  const existing = await User.findOne({ email: input.email }).lean()
  if (existing) {
    throw new AppError(
      'An account with this email address already exists.',
      409,
      { email: 'An account with this email address already exists.' },
    )
  }

  const passwordHash = await hashPassword(input.password)

  const user = await User.create({
    fullName: input.fullName,
    email: input.email,
    phone: input.phone,
    passwordHash,
    role: input.role,
    ...(input.role === 'business_owner'
      ? {
          businessName: input.businessName,
          businessType: input.businessType,
        }
      : {}),
    termsAcceptedAt: new Date(),
    refreshTokenVersion: 0,
    lastLoginAt: new Date(),
  })

  const accessToken = signAccessToken(String(user._id), user.role)
  const refreshToken = signRefreshToken(
    String(user._id),
    user.role,
    user.refreshTokenVersion,
    false,
  )

  void sendNotificationEmail({
    to: user.email,
    subject: 'Welcome to BookEase!',
    heading: `Welcome to BookEase, ${user.fullName}`,
    bodyText:
      'Your account is ready. Log in anytime to manage your appointments, schedules, and notifications.',
  })

  return {
    user: user.toSafeUser(),
    accessToken,
    refreshToken,
    rememberMe: false,
  }
}

export async function loginUser(input: LoginInput): Promise<AuthSessionResult> {
  const user = await User.findOne({ email: input.email }).select(
    '+passwordHash +refreshTokenVersion',
  )

  if (!user) {
    throw new AppError('Invalid email or password.', 401)
  }

  if (!user.isActive) {
    throw new AppError('This account has been deactivated.', 403)
  }

  const passwordValid = await comparePassword(input.password, user.passwordHash)
  if (!passwordValid) {
    throw new AppError('Invalid email or password.', 401)
  }

  user.lastLoginAt = new Date()
  await user.save()

  const accessToken = signAccessToken(String(user._id), user.role)
  const refreshToken = signRefreshToken(
    String(user._id),
    user.role,
    user.refreshTokenVersion ?? 0,
    input.rememberMe,
  )

  return {
    user: user.toSafeUser(),
    accessToken,
    refreshToken,
    rememberMe: input.rememberMe,
  }
}

export async function refreshUserSession(
  rawRefreshToken: string | undefined,
): Promise<AuthSessionResult> {
  if (!rawRefreshToken) {
    throw new AppError('Refresh token missing. Please log in again.', 401)
  }

  let payload: ReturnType<typeof verifyRefreshToken>
  try {
    payload = verifyRefreshToken(rawRefreshToken)
  } catch {
    throw new AppError('Session expired. Please log in again.', 401)
  }

  const user = await User.findById(payload.sub).select('+refreshTokenVersion')
  if (!user || !user.isActive) {
    throw new AppError('Account is unavailable or deactivated.', 401)
  }

  if ((user.refreshTokenVersion ?? 0) !== payload.ver) {
    throw new AppError('Session has been revoked. Please log in again.', 401)
  }

  const accessToken = signAccessToken(String(user._id), user.role)
  const refreshToken = signRefreshToken(
    String(user._id),
    user.role,
    user.refreshTokenVersion ?? 0,
    payload.rememberMe,
  )

  return {
    user: user.toSafeUser(),
    accessToken,
    refreshToken,
    rememberMe: payload.rememberMe,
  }
}

export async function revokeUserRefreshTokens(
  rawRefreshToken: string | undefined,
): Promise<void> {
  if (!rawRefreshToken) return

  try {
    const payload = verifyRefreshToken(rawRefreshToken)
    await User.findByIdAndUpdate(payload.sub, {
      $inc: { refreshTokenVersion: 1 },
    })
  } catch {
    // Token already invalid/expired; nothing to revoke
  }
}

export async function requestPasswordReset(
  input: ForgotPasswordInput,
): Promise<void> {
  const user = await User.findOne({ email: input.email })
  // Security: never reveal whether the email exists.
  if (!user || !user.isActive) {
    return
  }

  const { rawToken, tokenHash } = generateResetToken()
  const expiresAt = new Date(
    Date.now() + env.resetTokenExpiresMinutes * 60 * 1000,
  )

  user.passwordResetTokenHash = tokenHash
  user.passwordResetExpiresAt = expiresAt
  await user.save()

  const resetUrl = `${env.frontendUrl}/reset-password?token=${encodeURIComponent(rawToken)}`
  await sendPasswordResetEmail({
    to: user.email,
    fullName: user.fullName,
    resetUrl,
  })
}

export async function verifyPasswordResetToken(
  rawToken: string,
): Promise<boolean> {
  if (!rawToken || rawToken.length < 16) {
    return false
  }

  const tokenHash = hashResetToken(rawToken)
  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpiresAt: { $gt: new Date() },
    isActive: true,
  }).lean()

  return Boolean(user)
}

export async function resetUserPassword(
  input: ResetPasswordInput,
): Promise<void> {
  const tokenHash = hashResetToken(input.token)
  const user = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpiresAt: { $gt: new Date() },
    isActive: true,
  }).select('+passwordHash +passwordResetTokenHash +passwordResetExpiresAt +refreshTokenVersion')

  if (!user) {
    throw new AppError(
      'This password reset link is invalid or has expired.',
      400,
    )
  }

  user.passwordHash = await hashPassword(input.password)
  user.passwordResetTokenHash = undefined
  user.passwordResetExpiresAt = undefined
  user.refreshTokenVersion = (user.refreshTokenVersion ?? 0) + 1
  await user.save()
}
