import { Router } from 'express'
import {
  acceptStaffInviteHandler,
  createStaffHandler,
  deleteStaffHandler,
  getStaffProfileHandler,
  listStaffHandler,
  sendStaffInviteHandler,
  updateStaffHandler,
  updateStaffStatusHandler,
  updateStaffWorkingHoursHandler,
  verifyStaffInviteHandler,
} from '../controllers/staff.controller.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { validateBody } from '../middleware/validate.js'
import { USER_ROLES } from '../types/api.js'
import {
  acceptInvitationSchema,
  createStaffSchema,
  updateStaffSchema,
  updateStaffStatusSchema,
  updateWorkingHoursSchema,
} from '../validators/staff.validator.js'

const router = Router()

// Public invitation verification & acceptance endpoints (token-protected)
router.get('/invitations/verify/:token', verifyStaffInviteHandler)
router.post(
  '/invitations/accept',
  validateBody(acceptInvitationSchema),
  acceptStaffInviteHandler,
)

// All Staff Management routes require an authenticated Business Owner.
router.use(requireAuth, requireRole(USER_ROLES.BUSINESS_OWNER))

router.post('/', validateBody(createStaffSchema), createStaffHandler)
router.get('/', listStaffHandler)
router.get('/:id', getStaffProfileHandler)
router.put('/:id', validateBody(updateStaffSchema), updateStaffHandler)
router.patch(
  '/:id/status',
  validateBody(updateStaffStatusSchema),
  updateStaffStatusHandler,
)
router.put(
  '/:id/working-hours',
  validateBody(updateWorkingHoursSchema),
  updateStaffWorkingHoursHandler,
)
router.post('/:id/invite', sendStaffInviteHandler)
router.delete('/:id', deleteStaffHandler)

export default router
