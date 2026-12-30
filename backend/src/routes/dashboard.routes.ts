import { Router } from 'express'
import { getBusinessOverview } from '../controllers/dashboard.controller.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { USER_ROLES } from '../types/api.js'

const router = Router()

router.get(
  '/business',
  requireAuth,
  requireRole(USER_ROLES.BUSINESS_OWNER),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: 'Business dashboard access verified.',
      data: { role: req.user!.role },
    })
  },
)

router.get(
  '/business/overview',
  requireAuth,
  requireRole(USER_ROLES.BUSINESS_OWNER),
  getBusinessOverview,
)

router.get(
  '/customer',
  requireAuth,
  requireRole(USER_ROLES.CUSTOMER),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: 'Customer dashboard access verified.',
      data: { role: req.user!.role },
    })
  },
)

router.get(
  '/admin',
  requireAuth,
  requireRole(USER_ROLES.PLATFORM_ADMIN),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: 'Admin dashboard access verified.',
      data: { role: req.user!.role },
    })
  },
)

export default router
