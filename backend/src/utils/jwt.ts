import jwt, { type SignOptions } from 'jsonwebtoken'
import { env } from '../config/env.js'
import type { UserRole } from '../types/api.js'
import type { AccessTokenPayload, RefreshTokenPayload } from '../types/auth.js'

export function signAccessToken(userId: string, role: UserRole): string {
  const payload: AccessTokenPayload = {
    sub: userId,
    role,
    type: 'access',
  }
  const options: SignOptions = {
    expiresIn: env.jwt.accessExpiresIn as SignOptions['expiresIn'],
  }
  return jwt.sign(payload, env.jwt.secret, options)
}

export function signRefreshToken(
  userId: string,
  role: UserRole,
  refreshTokenVersion: number,
  rememberMe: boolean,
): string {
  const payload: RefreshTokenPayload = {
    sub: userId,
    role,
    ver: refreshTokenVersion,
    rememberMe,
    type: 'refresh',
  }
  const expiresIn = rememberMe
    ? env.jwt.refreshRememberExpiresIn
    : env.jwt.refreshExpiresIn
  const options: SignOptions = {
    expiresIn: expiresIn as SignOptions['expiresIn'],
  }
  return jwt.sign(payload, env.jwt.refreshSecret, options)
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(token, env.jwt.secret) as AccessTokenPayload
  if (!decoded || decoded.type !== 'access' || typeof decoded.sub !== 'string') {
    throw new Error('Invalid access token payload')
  }
  return decoded
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  const decoded = jwt.verify(token, env.jwt.refreshSecret) as RefreshTokenPayload
  if (
    !decoded ||
    decoded.type !== 'refresh' ||
    typeof decoded.sub !== 'string' ||
    typeof decoded.ver !== 'number'
  ) {
    throw new Error('Invalid refresh token payload')
  }
  return decoded
}
