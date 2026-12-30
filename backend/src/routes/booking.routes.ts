import { Router } from 'express'
import {
  cancelBookingHandler,
  createBookingHandler,
  getAvailabilityHandler,
  getBookingByIdHandler,
  getBusinessServicesHandler,
  getBusinessStaffHandler,
  getBusinessesHandler,
  getMyBookingsHandler,
  rescheduleBookingHandler,
} from '../controllers/booking.controller.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { validateBody } from '../middleware/validate.js'
import { USER_ROLES } from '../types/api.js'
import {
  cancelBookingSchema,
  createBookingSchema,
  rescheduleBookingSchema,
} from '../validators/booking.validator.js'

const router = Router()

// Public / discovery endpoints for booking flow
router.get('/businesses', getBusinessesHandler)
router.get('/businesses/:businessId/services', getBusinessServicesHandler)
router.get('/businesses/:businessId/staff', getBusinessStaffHandler)
router.get('/availability', getAvailabilityHandler)

// Customer-only booking endpoints
router.post(
  '/',
  requireAuth,
  requireRole(USER_ROLES.CUSTOMER),
  validateBody(createBookingSchema),
  createBookingHandler,
)
router.get(
  '/my-bookings',
  requireAuth,
  requireRole(USER_ROLES.CUSTOMER),
  getMyBookingsHandler,
)
router.get(
  '/:id',
  requireAuth,
  requireRole(USER_ROLES.CUSTOMER, USER_ROLES.BUSINESS_OWNER),
  getBookingByIdHandler,
)
router.patch(
  '/:id/cancel',
  requireAuth,
  requireRole(USER_ROLES.CUSTOMER),
  validateBody(cancelBookingSchema),
  cancelBookingHandler,
)
router.patch(
  '/:id/reschedule',
  requireAuth,
  requireRole(USER_ROLES.CUSTOMER),
  validateBody(rescheduleBookingSchema),
  rescheduleBookingHandler,
)

export default router
