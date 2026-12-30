import { Router } from 'express'
import {
  createServiceHandler,
  deleteServiceHandler,
  getServiceByIdHandler,
  listServicesHandler,
  updateServiceHandler,
  updateServiceStatusHandler,
} from '../controllers/service.controller.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { validateBody } from '../middleware/validate.js'
import { USER_ROLES } from '../types/api.js'
import {
  createServiceSchema,
  updateServiceSchema,
  updateServiceStatusSchema,
} from '../validators/service.validator.js'

const router = Router()

// All Service Management routes require an authenticated Business Owner.
router.use(requireAuth, requireRole(USER_ROLES.BUSINESS_OWNER))

router.post('/', validateBody(createServiceSchema), createServiceHandler)
router.get('/', listServicesHandler)
router.get('/:id', getServiceByIdHandler)
router.put('/:id', validateBody(updateServiceSchema), updateServiceHandler)
router.patch(
  '/:id/status',
  validateBody(updateServiceStatusSchema),
  updateServiceStatusHandler,
)
router.delete('/:id', deleteServiceHandler)

export default router
