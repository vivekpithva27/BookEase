import type { NextFunction, Request, Response } from 'express'
import { User } from '../models/User.js'
import type { UserRole } from '../types/api.js'
import { AppError } from '../utils/AppError.js'
import { ACCESS_COOKIE_NAME } from '../utils/cookies.js'
import { verifyAccessToken } from '../utils/jwt.js'

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const token = req.cookies?.[ACCESS_COOKIE_NAME] as string | undefined
  if (!token) {
    next(new AppError('Authentication required. Please log in.', 401))
    return
  }

  let payload: ReturnType<typeof verifyAccessToken>
  try {
    payload = verifyAccessToken(token)
  } catch {
    next(new AppError('Session expired or invalid. Please log in again.', 401))
    return
  }

  // Always load the authoritative user record from MongoDB — never trust role claims alone.
  const user = await User.findById(payload.sub)
  if (!user || !user.isActive) {
    next(new AppError('Account is unavailable or deactivated.', 401))
    return
  }

  req.user = user.toSafeUser()
  next()
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError('Authentication required.', 401))
      return
    }
    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError('You do not have permission to access this resource.', 403),
      )
      return
    }
    next()
  }
}
