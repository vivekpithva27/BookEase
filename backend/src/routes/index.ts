import { Router } from 'express'
import adminRoutes from './admin.routes.js'
import appointmentRoutes from './appointment.routes.js'
import authRoutes from './auth.routes.js'
import bookingRoutes from './booking.routes.js'
import calendarRoutes from './calendar.routes.js'
import dashboardRoutes from './dashboard.routes.js'
import healthRoutes from './health.routes.js'
import invoiceRoutes from './invoice.routes.js'
import notificationRoutes from './notification.routes.js'
import paymentRoutes from './payment.routes.js'
import serviceRoutes from './service.routes.js'
import staffRoutes from './staff.routes.js'

const router = Router()

router.use('/health', healthRoutes)
router.use('/auth', authRoutes)
router.use('/dashboard', dashboardRoutes)
router.use('/services', serviceRoutes)
router.use('/staff', staffRoutes)
router.use('/bookings', bookingRoutes)
router.use('/appointments', appointmentRoutes)
router.use('/calendar', calendarRoutes)
router.use('/payments', paymentRoutes)
router.use('/invoices', invoiceRoutes)
router.use('/notifications', notificationRoutes)
router.use('/admin', adminRoutes)

export default router
