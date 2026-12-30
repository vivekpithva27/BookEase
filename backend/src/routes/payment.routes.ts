import { Router } from 'express'
import {
  getPaymentByIdHandler,
  listPaymentsHandler,
  recordOfflinePaymentHandler,
  updatePaymentStatusHandler,
} from '../controllers/payment.controller.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { validateBody } from '../middleware/validate.js'
import { USER_ROLES } from '../types/api.js'
import {
  recordOfflinePaymentSchema,
  updatePaymentStatusSchema,
} from '../validators/payment.validator.js'

const router = Router()

router.use(requireAuth, requireRole(USER_ROLES.BUSINESS_OWNER))

router.get('/', listPaymentsHandler)
router.get('/:id', getPaymentByIdHandler)
router.post(
  '/offline',
  validateBody(recordOfflinePaymentSchema),
  recordOfflinePaymentHandler,
)
router.patch(
  '/:id/status',
  validateBody(updatePaymentStatusSchema),
  updatePaymentStatusHandler,
)

export default router
