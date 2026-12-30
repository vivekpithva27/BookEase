import { Router } from 'express'
import {
  calendarRescheduleHandler,
  createHolidayHandler,
  deleteHolidayHandler,
  getBusinessHoursHandler,
  getCalendarAppointmentsHandler,
  getCalendarAvailabilityHandler,
  listHolidaysHandler,
  updateBusinessHoursHandler,
} from '../controllers/calendar.controller.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { validateBody } from '../middleware/validate.js'
import { USER_ROLES } from '../types/api.js'
import {
  calendarRescheduleSchema,
  createHolidaySchema,
  updateBusinessHoursSchema,
} from '../validators/calendar.validator.js'

const router = Router()

router.use(requireAuth, requireRole(USER_ROLES.BUSINESS_OWNER))

router.get('/appointments', getCalendarAppointmentsHandler)
router.get('/availability', getCalendarAvailabilityHandler)
router.get('/business-hours', getBusinessHoursHandler)
router.put(
  '/business-hours',
  validateBody(updateBusinessHoursSchema),
  updateBusinessHoursHandler,
)
router.get('/holidays', listHolidaysHandler)
router.post('/holidays', validateBody(createHolidaySchema), createHolidayHandler)
router.delete('/holidays/:id', deleteHolidayHandler)
router.patch(
  '/appointments/:id/reschedule',
  validateBody(calendarRescheduleSchema),
  calendarRescheduleHandler,
)

export default router
