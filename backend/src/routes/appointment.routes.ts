import { Router } from 'express'
import {
  listBusinessAppointmentsHandler,
  updateAppointmentStatusHandler,
} from '../controllers/booking.controller.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { validateBody } from '../middleware/validate.js'
import { USER_ROLES } from '../types/api.js'
import { updateAppointmentStatusSchema } from '../validators/booking.validator.js'

const router = Router()

// Business Owner appointment management routes
router.use(requireAuth, requireRole(USER_ROLES.BUSINESS_OWNER))

router.get('/', listBusinessAppointmentsHandler)
router.patch(
  '/:id/status',
  validateBody(updateAppointmentStatusSchema),
  updateAppointmentStatusHandler,
)

export default router
