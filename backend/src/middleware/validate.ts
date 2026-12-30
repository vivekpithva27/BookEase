import type { NextFunction, Request, Response } from 'express'
import type { z } from 'zod'
import { AppError } from '../utils/AppError.js'

export function validateBody<T>(schema: z.ZodType<T>) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body)
    if (!result.success) {
      const fieldErrors: Record<string, string> = {}
      for (const issue of result.error.issues) {
        const key = issue.path.join('.') || 'body'
        if (!fieldErrors[key]) {
          fieldErrors[key] = issue.message
        }
      }
      const firstMessage =
        Object.values(fieldErrors)[0] ?? 'Validation failed.'
      next(new AppError(firstMessage, 400, fieldErrors))
      return
    }
    req.body = result.data
    next()
  }
}
