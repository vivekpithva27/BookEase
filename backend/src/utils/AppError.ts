export class AppError extends Error {
  public readonly statusCode: number
  public readonly isOperational: boolean
  public readonly errors?: Record<string, string>

  constructor(
    message: string,
    statusCode = 500,
    errors?: Record<string, string>,
    isOperational = true,
  ) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
    this.errors = errors
    this.isOperational = isOperational
    Error.captureStackTrace(this, this.constructor)
  }
}
