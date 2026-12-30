import type { SafeUser } from '../types/auth.js'

declare global {
  namespace Express {
    interface Request {
      user?: SafeUser
    }
  }
}

export {}
