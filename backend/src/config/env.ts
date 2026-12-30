import 'dotenv/config'
import crypto from 'node:crypto'

const parsePort = (value: string | undefined, fallback: number): number => {
  if (!value) return fallback
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

const parsePositiveInt = (value: string | undefined, fallback: number): number => {
  if (!value) return fallback
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

const parseOrigins = (value: string | undefined): string[] => {
  if (!value) return ['http://localhost:5173']
  return value
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean)
}

const nodeEnv = process.env.NODE_ENV ?? 'development'
const isProduction = nodeEnv === 'production'
const isTest = nodeEnv === 'test'

const jwtSecretFromEnv = process.env.JWT_SECRET?.trim()
const jwtRefreshSecretFromEnv = process.env.JWT_REFRESH_SECRET?.trim()

if (isProduction) {
  if (!jwtSecretFromEnv || jwtSecretFromEnv.length < 32) {
    throw new Error('JWT_SECRET must be set to at least 32 characters in production.')
  }
  if (!jwtRefreshSecretFromEnv || jwtRefreshSecretFromEnv.length < 32) {
    throw new Error(
      'JWT_REFRESH_SECRET must be set to at least 32 characters in production.',
    )
  }
} else if (!jwtSecretFromEnv && !isTest) {
  console.warn(
    '[env] JWT_SECRET is not set. Using an ephemeral random secret for this process only.',
  )
}

const resolvedJwtSecret =
  jwtSecretFromEnv || crypto.randomBytes(48).toString('hex')
const resolvedJwtRefreshSecret =
  jwtRefreshSecretFromEnv ||
  crypto.createHash('sha256').update(`${resolvedJwtSecret}:refresh`).digest('hex')

const frontendOrigins = parseOrigins(
  process.env.FRONTEND_URL ?? process.env.CLIENT_ORIGIN,
)

export const env = {
  nodeEnv,
  isProduction,
  isTest,
  port: parsePort(process.env.PORT, 5000),
  mongoUri: process.env.MONGODB_URI ?? '',
  frontendUrl: frontendOrigins[0] ?? 'http://localhost:5173',
  clientOrigins: frontendOrigins,
  jwt: {
    secret: resolvedJwtSecret,
    refreshSecret: resolvedJwtRefreshSecret,
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN?.trim() || '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN?.trim() || '7d',
    refreshRememberExpiresIn:
      process.env.JWT_REFRESH_REMEMBER_EXPIRES_IN?.trim() || '30d',
    accessMaxAgeMs: 15 * 60 * 1000,
    refreshMaxAgeMs: 7 * 24 * 60 * 60 * 1000,
    refreshRememberMaxAgeMs: 30 * 24 * 60 * 60 * 1000,
  },
  resetTokenExpiresMinutes: parsePositiveInt(
    process.env.PASSWORD_RESET_EXPIRES_MINUTES,
    30,
  ),
  bcryptRounds: parsePositiveInt(process.env.BCRYPT_SALT_ROUNDS, 12),
  email: {
    host: process.env.EMAIL_HOST?.trim() ?? '',
    port: parsePort(process.env.EMAIL_PORT, 587),
    secure: process.env.EMAIL_SECURE === 'true',
    user: process.env.EMAIL_USER?.trim() ?? '',
    pass: process.env.EMAIL_PASS ?? '',
    from: process.env.EMAIL_FROM?.trim() || 'BookEase <no-reply@bookease.example>',
  },
  rateLimit: {
    loginMax: parsePositiveInt(process.env.RATE_LIMIT_LOGIN_MAX, 10),
    windowMs: parsePositiveInt(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
  },
} as const
