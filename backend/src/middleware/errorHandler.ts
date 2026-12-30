import type { NextFunction, Request, Response } from 'express'
import { env } from '../config/env.js'
import { AppError } from '../utils/AppError.js'

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  let statusCode = err instanceof AppError ? err.statusCode : 500
  let message =
    err instanceof AppError || !env.isProduction
      ? err.message
      : 'Internal server error'
  let errors = err instanceof AppError ? err.errors : undefined

  // Handle MongoDB duplicate key errors cleanly without leaking internals
  if (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: number }).code === 11000
  ) {
    statusCode = 409
    message = 'An account with this email address already exists.'
    errors = { email: message }
  }

  if (statusCode >= 500) {
    console.error('[error]', err)
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
    ...(env.isProduction ? {} : { stack: err.stack }),
  })
}
