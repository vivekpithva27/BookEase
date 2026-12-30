import { Router } from 'express'
import {
  createInvoiceHandler,
  downloadInvoicePdfHandler,
  getInvoiceByIdHandler,
  listInvoicesHandler,
} from '../controllers/payment.controller.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { validateBody } from '../middleware/validate.js'
import { USER_ROLES } from '../types/api.js'
import { createInvoiceSchema } from '../validators/payment.validator.js'

const router = Router()

router.use(requireAuth, requireRole(USER_ROLES.BUSINESS_OWNER))

router.get('/', listInvoicesHandler)
router.get('/:id', getInvoiceByIdHandler)
router.get('/:id/pdf', downloadInvoicePdfHandler)
router.post('/', validateBody(createInvoiceSchema), createInvoiceHandler)

export default router
