import { Router } from 'express'
import {
  checkResetToken,
  forgotPassword,
  getMe,
  login,
  logout,
  refresh,
  register,
  resetPassword,
} from '../controllers/auth.controller.js'
import { requireAuth } from '../middleware/auth.js'
import {
  forgotPasswordRateLimiter,
  loginRateLimiter,
  registerRateLimiter,
  resetPasswordRateLimiter,
} from '../middleware/rateLimit.js'
import { validateBody } from '../middleware/validate.js'
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '../validators/auth.validator.js'

const router = Router()

router.post('/register', registerRateLimiter, validateBody(registerSchema), register)
router.post('/login', loginRateLimiter, validateBody(loginSchema), login)
router.post('/refresh', refresh)
router.post('/logout', logout)
router.get('/me', requireAuth, getMe)
router.post(
  '/forgot-password',
  forgotPasswordRateLimiter,
  validateBody(forgotPasswordSchema),
  forgotPassword,
)
router.get('/verify-reset-token/:token', resetPasswordRateLimiter, checkResetToken)
router.post(
  '/reset-password',
  resetPasswordRateLimiter,
  validateBody(resetPasswordSchema),
  resetPassword,
)

export default router
