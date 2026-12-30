import { Router } from 'express'
import {
  getAdminAnalyticsHandler,
  getAdminAppointmentByIdHandler,
  getAdminBusinessByIdHandler,
  getAdminPaymentAnalyticsHandler,
  getAdminSettingsHandler,
  getAdminStatsHandler,
  getAdminUserByIdHandler,
  listAdminActivityLogsHandler,
  listAdminAppointmentsHandler,
  listAdminBusinessesHandler,
  listAdminPaymentsHandler,
  listAdminUsersHandler,
  updateAdminBusinessStatusHandler,
  updateAdminSettingsHandler,
  updateAdminUserStatusHandler,
} from '../controllers/admin.controller.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { validateBody } from '../middleware/validate.js'
import { USER_ROLES } from '../types/api.js'
import {
  updateBusinessStatusSchema,
  updatePlatformSettingsSchema,
  updateUserStatusSchema,
} from '../validators/admin.validator.js'

const router = Router()

// Strictly Platform Administrator only
router.use(requireAuth, requireRole(USER_ROLES.PLATFORM_ADMIN))

router.get('/dashboard/stats', getAdminStatsHandler)
router.get('/dashboard/analytics', getAdminAnalyticsHandler)

router.get('/users', listAdminUsersHandler)
router.get('/users/:id', getAdminUserByIdHandler)
router.patch(
  '/users/:id/status',
  validateBody(updateUserStatusSchema),
  updateAdminUserStatusHandler,
)

router.get('/businesses', listAdminBusinessesHandler)
router.get('/businesses/:id', getAdminBusinessByIdHandler)
router.patch(
  '/businesses/:id/status',
  validateBody(updateBusinessStatusSchema),
  updateAdminBusinessStatusHandler,
)

router.get('/appointments', listAdminAppointmentsHandler)
router.get('/appointments/:id', getAdminAppointmentByIdHandler)

router.get('/payments', listAdminPaymentsHandler)
router.get('/payments/analytics', getAdminPaymentAnalyticsHandler)

router.get('/activity-logs', listAdminActivityLogsHandler)

router.get('/settings', getAdminSettingsHandler)
router.put(
  '/settings',
  validateBody(updatePlatformSettingsSchema),
  updateAdminSettingsHandler,
)

export default router
